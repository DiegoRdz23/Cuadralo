import { describe, expect, it, vi, type Mock } from "vitest";
import {
  INVOICE_LEASE_MS,
  RESEND_COOLDOWN_MS,
  getInvoiceDownloadUrl,
  invoiceSkipReason,
  issueInvoiceForSale,
  maskEmail,
  resendBlock,
  resendInvoiceEmail,
  type InvoiceableSale,
  type InvoiceStore,
  type SaleInvoice,
} from "@/lib/invoices/service";
import { InvoiceProviderError, type InvoiceProvider, type ProviderInvoice } from "@/lib/invoices/provider";

const NOW = new Date("2026-12-08T18:00:00Z");

const customer = {
  legalName: "CAMARAS DEL NORTE",
  taxId: "CNO010101AB1",
  taxSystem: "601",
  zip: "64000",
  email: "cliente@example.com",
  cfdiUse: "G03",
};

function paidSale(over: Partial<InvoiceableSale> = {}): InvoiceableSale {
  return {
    id: "sale1",
    mode: "VENDOR",
    status: "PAID",
    concept: "Lente 50mm",
    amount: 1160,
    customer,
    invoice: { status: "PENDING" },
    ...over,
  };
}

/** In-memory store that applies the same eligibility rule as Firestore. */
function memoryStore(initial: InvoiceableSale | null) {
  const sale = initial ? structuredClone(initial) : null;
  const saved: SaleInvoice[] = [];
  const store: InvoiceStore = {
    async getSale() {
      return sale;
    },
    async claim(_id, now, leaseMs) {
      const skip = invoiceSkipReason(sale, now);
      if (skip || !sale) return { claimed: false, outcome: skip ?? "NOT_FOUND" };
      sale.invoice = { ...sale.invoice, lockedUntil: new Date(now.getTime() + leaseMs) };
      return { claimed: true, sale: structuredClone(sale) };
    },
    async saveInvoice(_id, invoice) {
      const { lockedUntil, ...rest } = invoice;
      void lockedUntil;
      saved.push(rest);
      if (sale) sale.invoice = rest;
    },
    async claimResend(_id, now, cooldownMs) {
      const block = resendBlock(sale, now, cooldownMs);
      if (block || !sale) return { claimed: false, ...(block ?? { reason: "NOT_FOUND" as const }) };
      sale.invoice = { ...sale.invoice, resentAt: now };
      return { claimed: true, providerId: sale.invoice.providerId!, email: sale.customer!.email };
    },
    async markEmailed(_id, emailedAt) {
      if (!sale) return;
      const { emailError, ...rest } = sale.invoice;
      void emailError;
      sale.invoice = { ...rest, emailedAt };
    },
  };
  return { store, saved, current: () => sale };
}

type FakeProvider = { [K in keyof InvoiceProvider]: Mock<InvoiceProvider[K]> };

function fakeProvider(over: Partial<FakeProvider> = {}): FakeProvider {
  const valid: ProviderInvoice = { id: "inv_1", status: "valid", uuid: "uuid-1", verificationUrl: "https://sat/verif" };
  return {
    issue: vi.fn<InvoiceProvider["issue"]>(async () => valid),
    retrieve: vi.fn<InvoiceProvider["retrieve"]>(async () => valid),
    findByExternalId: vi.fn<InvoiceProvider["findByExternalId"]>(async () => null),
    sendByEmail: vi.fn<InvoiceProvider["sendByEmail"]>(async () => undefined),
    downloadUrl: vi.fn<InvoiceProvider["downloadUrl"]>(async () => ({ url: "https://signed/x.pdf", expiresAt: null })),
    ...over,
  };
}

const quiet = () => {};

describe("invoiceSkipReason", () => {
  it("only invoices paid sales with tax data that are not issued or locked", () => {
    expect(invoiceSkipReason(null, NOW)).toBe("NOT_FOUND");
    expect(invoiceSkipReason(paidSale({ status: "PENDING" }), NOW)).toBe("NOT_PAID");
    expect(invoiceSkipReason(paidSale({ status: "AMOUNT_MISMATCH" }), NOW)).toBe("NOT_PAID");
    expect(invoiceSkipReason(paidSale({ customer: undefined }), NOW)).toBe("NO_CUSTOMER");
    expect(invoiceSkipReason(paidSale({ invoice: { status: "ISSUED" } }), NOW)).toBe("ALREADY_ISSUED");
    const locked = paidSale({ invoice: { status: "PENDING", lockedUntil: new Date(NOW.getTime() + 1000) } });
    expect(invoiceSkipReason(locked, NOW)).toBe("IN_PROGRESS");
    const expiredLock = paidSale({ invoice: { status: "FAILED", lockedUntil: new Date(NOW.getTime() - 1) } });
    expect(invoiceSkipReason(expiredLock, NOW)).toBeNull();
  });
});

describe("issueInvoiceForSale", () => {
  it("issues, emails and stores the invoice for a paid sale", async () => {
    const { store, current } = memoryStore(paidSale());
    const provider = fakeProvider();
    const res = await issueInvoiceForSale("sale1", { store, provider: () => provider, now: () => NOW, log: quiet });

    expect(res).toEqual({ outcome: "ISSUED" });
    expect(provider.issue).toHaveBeenCalledWith({
      externalId: "sale1",
      idempotencyKey: "cuadralo-sale1-1",
      customer,
      concept: "Lente 50mm",
      amount: 1160,
    });
    expect(provider.findByExternalId).not.toHaveBeenCalled();
    expect(provider.sendByEmail).toHaveBeenCalledWith("inv_1", "cliente@example.com");
    expect(current()?.invoice).toEqual({
      status: "ISSUED",
      attempts: 1,
      providerId: "inv_1",
      uuid: "uuid-1",
      verificationUrl: "https://sat/verif",
      issuedAt: NOW,
      emailedAt: NOW,
      updatedAt: NOW,
    });
    expect(current()?.status).toBe("PAID");
  });

  it("invoices the amount pey reported when present", async () => {
    const { store } = memoryStore(paidSale({ paidAmount: 1160.5 }));
    const provider = fakeProvider();
    await issueInvoiceForSale("sale1", { store, provider: () => provider, now: () => NOW, log: quiet });
    expect(provider.issue.mock.calls[0][0]).toMatchObject({ amount: 1160.5 });
  });

  it("does nothing for unpaid, mismatched, already issued or Modo B sales", async () => {
    for (const sale of [
      paidSale({ status: "PENDING" }),
      paidSale({ status: "AMOUNT_MISMATCH" }),
      paidSale({ invoice: { status: "ISSUED", providerId: "inv_0" } }),
      paidSale({ mode: "RESTAURANT", customer: undefined, invoice: { status: "NOT_REQUESTED" } }),
    ]) {
      const { store, saved } = memoryStore(sale);
      const provider = fakeProvider();
      const res = await issueInvoiceForSale("sale1", { store, provider: () => provider, now: () => NOW, log: quiet });
      expect(["NOT_PAID", "ALREADY_ISSUED", "NO_CUSTOMER"]).toContain(res.outcome);
      expect(provider.issue).not.toHaveBeenCalled();
      expect(saved).toHaveLength(0);
    }
  });

  it("does not invoice twice when the webhook and a retry race", async () => {
    const { store } = memoryStore(paidSale());
    let release!: (v: ProviderInvoice) => void;
    const provider = fakeProvider({
      issue: vi.fn<InvoiceProvider["issue"]>(() => new Promise<ProviderInvoice>((r) => (release = r))),
    });
    const deps = { store, provider: () => provider, now: () => NOW, log: quiet };

    const first = issueInvoiceForSale("sale1", deps);
    await Promise.resolve();
    await Promise.resolve();
    const second = await issueInvoiceForSale("sale1", deps);
    expect(second.outcome).toBe("IN_PROGRESS");

    release({ id: "inv_1", status: "valid", uuid: "u" });
    expect((await first).outcome).toBe("ISSUED");
    expect(provider.issue).toHaveBeenCalledTimes(1);
  });

  it("marks FAILED with a Spanish message and keeps the sale PAID", async () => {
    const { store, current } = memoryStore(paidSale());
    const provider = fakeProvider({
      issue: vi.fn<InvoiceProvider["issue"]>(async () => {
        throw new InvoiceProviderError(400, "El RFC del receptor no es válido.", "invalid_tax_id", "log_1");
      }),
    });
    const log = vi.fn();
    const res = await issueInvoiceForSale("sale1", { store, provider: () => provider, now: () => NOW, log });

    expect(res.outcome).toBe("FAILED");
    expect(res.error).toBe("Facturapi rechazó la factura: El RFC del receptor no es válido.");
    expect(current()?.status).toBe("PAID");
    expect(current()?.invoice).toMatchObject({ status: "FAILED", attempts: 1, error: res.error });
    // Logs carry ids and codes only, never tax data.
    const logged = JSON.stringify(log.mock.calls);
    expect(logged).not.toContain(customer.taxId);
    expect(logged).not.toContain(customer.email);
    expect(logged).toContain("log_1");
  });

  it("turns a missing FACTURAPI_KEY into a FAILED invoice", async () => {
    const { store, current } = memoryStore(paidSale());
    const envErr = Object.assign(new Error("missing"), { name: "EnvError" });
    const res = await issueInvoiceForSale("sale1", {
      store,
      provider: () => {
        throw envErr;
      },
      now: () => NOW,
      log: quiet,
    });
    expect(res.outcome).toBe("FAILED");
    expect(current()?.invoice.error).toContain("FACTURAPI_KEY");
  });

  it("retries after a failure with a new idempotency key, recovering an invoice created by a lost attempt", async () => {
    const { store } = memoryStore(paidSale({ invoice: { status: "FAILED", attempts: 1, error: "x" } }));
    const recovered: ProviderInvoice = { id: "inv_lost", status: "valid", uuid: "u2" };
    const provider = fakeProvider({ findByExternalId: vi.fn<InvoiceProvider["findByExternalId"]>(async () => recovered) });
    const res = await issueInvoiceForSale("sale1", { store, provider: () => provider, now: () => NOW, log: quiet });

    expect(res.outcome).toBe("ISSUED");
    expect(provider.findByExternalId).toHaveBeenCalledWith("sale1");
    expect(provider.issue).not.toHaveBeenCalled();
  });

  it("creates a new invoice on retry when none exists, using attempt number in the key", async () => {
    const { store, current } = memoryStore(paidSale({ invoice: { status: "FAILED", attempts: 2 } }));
    const provider = fakeProvider();
    await issueInvoiceForSale("sale1", { store, provider: () => provider, now: () => NOW, log: quiet });
    expect(provider.issue.mock.calls[0][0]).toMatchObject({ idempotencyKey: "cuadralo-sale1-3" });
    expect(current()?.invoice).toMatchObject({ status: "ISSUED", attempts: 3 });
    expect(current()?.invoice.error).toBeUndefined();
  });

  it("recovers on idempotency_key_in_use", async () => {
    const { store } = memoryStore(paidSale());
    const provider = fakeProvider({
      issue: vi.fn<InvoiceProvider["issue"]>(async () => {
        throw new InvoiceProviderError(409, "in use", "idempotency_key_in_use");
      }),
      findByExternalId: vi.fn<InvoiceProvider["findByExternalId"]>(async () => ({ id: "inv_9", status: "valid" })),
    });
    const res = await issueInvoiceForSale("sale1", { store, provider: () => provider, now: () => NOW, log: quiet });
    expect(res.outcome).toBe("ISSUED");
  });

  it("keeps a 202/pending invoice and checks it on the next attempt instead of re-creating it", async () => {
    const { store, current } = memoryStore(paidSale());
    const provider = fakeProvider({ issue: vi.fn<InvoiceProvider["issue"]>(async () => ({ id: "inv_p", status: "pending" })) });
    const deps = { store, provider: () => provider, now: () => NOW, log: quiet };

    expect((await issueInvoiceForSale("sale1", deps)).outcome).toBe("PENDING");
    expect(current()?.invoice).toMatchObject({ status: "PENDING", providerId: "inv_p" });

    provider.retrieve.mockResolvedValueOnce({ id: "inv_p", status: "valid", uuid: "u3" });
    expect((await issueInvoiceForSale("sale1", deps)).outcome).toBe("ISSUED");
    expect(provider.retrieve).toHaveBeenCalledWith("inv_p");
    expect(provider.issue).toHaveBeenCalledTimes(1);
    expect(current()?.invoice).toMatchObject({ status: "ISSUED", providerId: "inv_p", uuid: "u3" });
  });

  it("re-creates when a pending invoice ended up failed at Facturapi", async () => {
    const { store } = memoryStore(paidSale({ invoice: { status: "PENDING", providerId: "inv_p", attempts: 1 } }));
    const provider = fakeProvider({ retrieve: vi.fn<InvoiceProvider["retrieve"]>(async () => ({ id: "inv_p", status: "failed" })) });
    const res = await issueInvoiceForSale("sale1", { store, provider: () => provider, now: () => NOW, log: quiet });
    expect(res.outcome).toBe("ISSUED");
    expect(provider.issue).toHaveBeenCalledTimes(1);
  });

  it("stays ISSUED when only the email fails", async () => {
    const { store, current } = memoryStore(paidSale());
    const provider = fakeProvider({
      sendByEmail: vi.fn<InvoiceProvider["sendByEmail"]>(async () => {
        throw new InvoiceProviderError(500, "smtp");
      }),
    });
    const res = await issueInvoiceForSale("sale1", { store, provider: () => provider, now: () => NOW, log: quiet });
    expect(res.outcome).toBe("ISSUED");
    expect(current()?.invoice.status).toBe("ISSUED");
    expect(current()?.invoice.emailError).toMatch(/correo/);
    expect(current()?.invoice.emailedAt).toBeUndefined();
  });

  it("returns NOT_FOUND for an unknown sale and never throws if the store fails", async () => {
    const { store } = memoryStore(null);
    expect((await issueInvoiceForSale("nope", { store, provider: () => fakeProvider(), log: quiet })).outcome).toBe(
      "NOT_FOUND",
    );
    const broken: InvoiceStore = { ...store, claim: async () => Promise.reject(new Error("firestore down")) };
    const res = await issueInvoiceForSale("x", { store: broken, provider: () => fakeProvider(), log: quiet });
    expect(res.outcome).toBe("FAILED");
  });

  it("uses a one-minute lease", () => {
    expect(INVOICE_LEASE_MS).toBe(60_000);
  });
});

describe("getInvoiceDownloadUrl", () => {
  it("returns a fresh signed URL only for issued invoices", async () => {
    const provider = fakeProvider();
    const issued = memoryStore(paidSale({ invoice: { status: "ISSUED", providerId: "inv_1" } }));
    expect(await getInvoiceDownloadUrl("sale1", "xml", { store: issued.store, provider: () => provider })).toEqual({
      ok: true,
      url: "https://signed/x.pdf",
      expiresAt: null,
    });
    expect(provider.downloadUrl).toHaveBeenCalledWith("inv_1", "xml");

    const failed = memoryStore(paidSale({ invoice: { status: "FAILED" } }));
    expect(await getInvoiceDownloadUrl("sale1", "pdf", { store: failed.store, provider: () => provider })).toEqual({
      ok: false,
      reason: "NOT_ISSUED",
    });
    const none = memoryStore(null);
    expect(await getInvoiceDownloadUrl("x", "pdf", { store: none.store, provider: () => provider })).toEqual({
      ok: false,
      reason: "NOT_FOUND",
    });
  });
});

describe("resendInvoiceEmail", () => {
  const issued = (over: Partial<SaleInvoice> = {}) =>
    paidSale({ invoice: { status: "ISSUED", providerId: "inv_1", emailedAt: NOW, ...over } });
  const at = (ms: number) => () => new Date(NOW.getTime() + ms);

  it("emails the issued CFDI again to the stored address only and returns it masked", async () => {
    const mem = memoryStore(issued({ emailError: "falló el correo" }));
    const provider = fakeProvider();
    const res = await resendInvoiceEmail("sale1", { store: mem.store, provider: () => provider, now: at(5_000), log: quiet });
    expect(res).toEqual({ ok: true, maskedEmail: "c•••@example.com" });
    expect(provider.sendByEmail).toHaveBeenCalledTimes(1);
    expect(provider.sendByEmail).toHaveBeenCalledWith("inv_1", "cliente@example.com");
    expect(provider.issue).not.toHaveBeenCalled();
    expect(mem.current()?.invoice.emailError).toBeUndefined();
    expect(mem.current()?.invoice.emailedAt).toEqual(new Date(NOW.getTime() + 5_000));
    expect(mem.current()?.status).toBe("PAID");
  });

  it("waits 15 minutes between two resends of the same sale", async () => {
    expect(RESEND_COOLDOWN_MS).toBe(15 * 60_000);
    const mem = memoryStore(issued());
    const provider = fakeProvider();
    const deps = (ms: number) => ({ store: mem.store, provider: () => provider, now: at(ms), log: quiet });
    expect((await resendInvoiceEmail("sale1", deps(0))).ok).toBe(true);
    expect(await resendInvoiceEmail("sale1", deps(10 * 60_000))).toEqual({
      ok: false,
      reason: "TOO_SOON",
      retryAfterMs: RESEND_COOLDOWN_MS - 10 * 60_000,
    });
    expect((await resendInvoiceEmail("sale1", deps(RESEND_COOLDOWN_MS))).ok).toBe(true);
    expect(provider.sendByEmail).toHaveBeenCalledTimes(2);
  });

  it("does nothing for sales without an issued CFDI or without an email", async () => {
    const provider = fakeProvider();
    const run = (sale: InvoiceableSale | null) =>
      resendInvoiceEmail("sale1", { store: memoryStore(sale).store, provider: () => provider, now: at(0), log: quiet });
    expect(await run(null)).toEqual({ ok: false, reason: "NOT_FOUND" });
    expect(await run(paidSale({ invoice: { status: "FAILED", error: "x" } }))).toEqual({ ok: false, reason: "NOT_ISSUED" });
    expect(await run(paidSale({ invoice: { status: "PENDING", providerId: "inv_1" } }))).toEqual({ ok: false, reason: "NOT_ISSUED" });
    expect(await run(paidSale({ customer: undefined, invoice: { status: "ISSUED", providerId: "inv_1" } }))).toEqual({
      ok: false,
      reason: "NO_EMAIL",
    });
    expect(provider.sendByEmail).not.toHaveBeenCalled();
  });

  it("reports a failed send without saving an email error over the first delivery", async () => {
    const mem = memoryStore(issued());
    const provider = fakeProvider({
      sendByEmail: vi.fn<InvoiceProvider["sendByEmail"]>(async () => {
        throw new InvoiceProviderError(503, "down");
      }),
    });
    const res = await resendInvoiceEmail("sale1", { store: mem.store, provider: () => provider, now: at(0), log: quiet });
    expect(res).toMatchObject({ ok: false, reason: "SEND_FAILED" });
    expect(mem.current()?.invoice.emailError).toBeUndefined();
    expect(mem.current()?.invoice.status).toBe("ISSUED");
  });
});

describe("maskEmail", () => {
  it("keeps the first letter and the domain", () => {
    expect(maskEmail("ana.lopez@gmail.com")).toBe("a•••@gmail.com");
    expect(maskEmail("@raro")).toBe("•••");
  });
});
