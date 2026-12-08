import { describe, expect, it, vi } from "vitest";
import { FacturapiError } from "facturapi";
import { buildInvoiceBody, DEFAULT_PRODUCT_KEY, FacturapiProvider, PAYMENT_FORM } from "@/lib/invoices/facturapi";
import { InvoiceProviderError } from "@/lib/invoices/provider";

const req = {
  externalId: "sale1",
  idempotencyKey: "cuadralo-sale1-1",
  concept: "Lente 50mm",
  amount: 1160,
  customer: {
    legalName: "CAMARAS DEL NORTE",
    taxId: "CNO010101AB1",
    taxSystem: "601",
    zip: "64000",
    email: "cliente@example.com",
    cfdiUse: "G03",
  },
};

function fakeInvoices() {
  return {
    create: vi.fn(async () => ({ id: "inv_1", status: "valid", uuid: "u1", verification_url: "https://v" })),
    retrieve: vi.fn(async () => ({ id: "inv_1", status: "pending" })),
    list: vi.fn(async () => ({ data: [] as unknown[] })),
    sendByEmail: vi.fn(async () => ({ ok: true })),
    downloadPdfUrl: vi.fn(async () => ({ url: "https://s/pdf", expires_at: "2026-12-08T18:10:00Z" })),
    downloadXmlUrl: vi.fn(async () => ({ url: "https://s/xml", expires_at: new Date("2026-12-08T18:10:00Z") })),
  };
}

function provider(invoices = fakeInvoices(), opts = {}) {
  // The fake only implements what the provider calls.
  return { p: new FacturapiProvider({ invoices } as never, opts), invoices };
}

describe("buildInvoiceBody", () => {
  it("maps a sale to an income CFDI with VAT included", () => {
    expect(buildInvoiceBody(req)).toEqual({
      type: "I",
      customer: {
        legal_name: "CAMARAS DEL NORTE",
        tax_id: "CNO010101AB1",
        tax_system: "601",
        email: "cliente@example.com",
        address: { zip: "64000" },
      },
      items: [
        {
          quantity: 1,
          product: {
            description: "Lente 50mm",
            product_key: DEFAULT_PRODUCT_KEY,
            price: 1160,
            tax_included: true,
            taxes: [{ type: "IVA", rate: 0.16 }],
          },
        },
      ],
      use: "G03",
      payment_form: PAYMENT_FORM,
      payment_method: "PUE",
      currency: "MXN",
      external_id: "sale1",
      idempotency_key: "cuadralo-sale1-1",
    });
  });

  it("accepts a configured product key", () => {
    expect(buildInvoiceBody(req, { productKey: "45121500" }).items[0].product.product_key).toBe("45121500");
  });
});

describe("FacturapiProvider", () => {
  it("creates and normalises the invoice", async () => {
    const { p, invoices } = provider();
    expect(await p.issue(req)).toEqual({ id: "inv_1", status: "valid", uuid: "u1", verificationUrl: "https://v" });
    expect(invoices.create).toHaveBeenCalledWith(buildInvoiceBody(req));
  });

  it("finds a valid invoice by external_id before a pending one", async () => {
    const invoices = fakeInvoices();
    invoices.list.mockResolvedValueOnce({
      data: [
        { id: "a", status: "failed" },
        { id: "b", status: "pending" },
        { id: "c", status: "valid" },
      ],
    });
    const { p } = provider(invoices);
    expect((await p.findByExternalId("sale1"))?.id).toBe("c");
    expect(invoices.list).toHaveBeenCalledWith({ external_id: "sale1", limit: 10 });
    expect(await p.findByExternalId("sale1")).toBeNull();
  });

  it("sends by email to the customer address", async () => {
    const { p, invoices } = provider();
    await p.sendByEmail("inv_1", "cliente@example.com");
    expect(invoices.sendByEmail).toHaveBeenCalledWith("inv_1", { email: "cliente@example.com" });
  });

  it("returns fresh download URLs for PDF and XML", async () => {
    const { p } = provider();
    expect(await p.downloadUrl("inv_1", "pdf")).toEqual({ url: "https://s/pdf", expiresAt: "2026-12-08T18:10:00Z" });
    expect(await p.downloadUrl("inv_1", "xml")).toEqual({
      url: "https://s/xml",
      expiresAt: "2026-12-08T18:10:00.000Z",
    });
  });

  it("wraps FacturapiError with status, code and logId", async () => {
    const invoices = fakeInvoices();
    invoices.create.mockRejectedValueOnce(
      new FacturapiError({ message: "RFC inválido", status: 400, code: "invalid", logId: "log_1" }),
    );
    const { p } = provider(invoices);
    const err = await p.issue(req).catch((e) => e);
    expect(err).toBeInstanceOf(InvoiceProviderError);
    expect(err).toMatchObject({ status: 400, code: "invalid", logId: "log_1" });
    expect(err.userMessage).toBe("Facturapi rechazó la factura: RFC inválido");
  });

  it("maps auth, rate limit and network errors to actionable messages", () => {
    expect(new InvoiceProviderError(401, "x").userMessage).toMatch(/FACTURAPI_KEY/);
    expect(new InvoiceProviderError(429, "x").userMessage).toMatch(/minuto/);
    expect(new InvoiceProviderError(0, "x").userMessage).toMatch(/no respondió/);
  });
});
