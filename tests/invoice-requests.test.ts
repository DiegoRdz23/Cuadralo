import { describe, expect, it } from "vitest";
import type { PeyPaymentEvent } from "@/lib/pey/webhook";
import {
  createInvoiceRequest,
  INVOICE_DOWNLOAD_WINDOW_MS,
  INVOICE_REQUEST_TTL_MS,
  isTokenFormat,
  redeemBlock,
  requestState,
  submitInvoiceRequest,
  type InvoiceRequestRecord,
  type InvoiceRequestStore,
  type RequestSale,
} from "@/lib/invoice-requests/service";
import { handlePaymentEvent } from "@/lib/sales/payments";
import type { CustomerData } from "@/lib/sales/schema";
import { memoryStore, type MemSale } from "./support/memory-payment-store";

// In-memory fake of invoiceRequests + sales + publicSales: test-only (CLAUDE.md: fakes live only in tests).
interface MemDb {
  requests: Map<string, InvoiceRequestRecord>;
  sales: Map<string, RequestSale & { customer?: CustomerData }>;
  publicSales: Map<string, { invoiceLinkToken?: string; invoiceStatus?: string }>;
}

function memoryRequestStore(db: MemDb): InvoiceRequestStore {
  return {
    async create(saleId, token, now, expiresAt) {
      const pub = db.publicSales.get(saleId) ?? {};
      if (pub.invoiceLinkToken) return pub.invoiceLinkToken;
      db.requests.set(token, { saleId, createdAt: now, expiresAt });
      db.publicSales.set(saleId, { ...pub, invoiceLinkToken: token });
      return token;
    },
    async read(token) {
      const req = db.requests.get(token) ?? null;
      return { req, sale: req ? (db.sales.get(req.saleId) ?? null) : null };
    },
    async redeem(token, customer, now) {
      const req = db.requests.get(token) ?? null;
      const sale = req ? (db.sales.get(req.saleId) ?? null) : null;
      const block = redeemBlock(req, sale, now);
      if (block || !req || !sale) return { ok: false, reason: block ?? "NOT_FOUND" };
      sale.customer = customer;
      sale.invoiceStatus = "PENDING";
      delete sale.invoiceError;
      req.usedAt = now;
      db.publicSales.set(req.saleId, { ...db.publicSales.get(req.saleId), invoiceStatus: "PENDING" });
      return { ok: true, saleId: req.saleId };
    },
  };
}

const T0 = new Date("2026-12-10T20:00:00Z");
const TOKEN = "AbCdEfGhIjKlMnOpQrStUv_-";
const customer: CustomerData = {
  legalName: "JUAN PEREZ LOPEZ",
  taxId: "PELJ800101AB1",
  taxSystem: "612",
  zip: "06600",
  email: "juan@example.com",
  cfdiUse: "G03",
};

const paidTable = (over: Partial<RequestSale> = {}): RequestSale => ({
  mode: "RESTAURANT",
  status: "PAID",
  concept: "MESA 4",
  amount: 385.5,
  invoiceStatus: "NOT_REQUESTED",
  ...over,
});

function setup(sale: RequestSale = paidTable()) {
  const db: MemDb = { requests: new Map(), sales: new Map([["sale_1", sale]]), publicSales: new Map() };
  return { db, store: memoryRequestStore(db) };
}

async function withRequest(sale?: RequestSale) {
  const s = setup(sale);
  await createInvoiceRequest("sale_1", { store: s.store, newToken: () => TOKEN, now: () => T0 });
  return s;
}

describe("token format", () => {
  it("accepts 24 base64url chars only", () => {
    expect(isTokenFormat(TOKEN)).toBe(true);
    expect(isTokenFormat("token-falso")).toBe(false);
    expect(isTokenFormat(TOKEN + "x")).toBe(false);
    expect(isTokenFormat("../../sales/sale_1xxxxxxx")).toBe(false);
  });
});

describe("createInvoiceRequest", () => {
  it("creates invoiceRequests/{token} for 24 h and publishes the token on publicSales", async () => {
    const { db } = await withRequest();
    expect(db.requests.get(TOKEN)).toEqual({
      saleId: "sale_1",
      createdAt: T0,
      expiresAt: new Date(T0.getTime() + INVOICE_REQUEST_TTL_MS),
    });
    expect(db.publicSales.get("sale_1")?.invoiceLinkToken).toBe(TOKEN);
  });

  it("never creates a second token for the same sale", async () => {
    const { db, store } = await withRequest();
    const again = await createInvoiceRequest("sale_1", { store, newToken: () => "zzzzzzzzzzzzzzzzzzzzzzzz", now: () => T0 });
    expect(again).toBe(TOKEN);
    expect(db.requests.size).toBe(1);
  });
});

describe("submitInvoiceRequest", () => {
  it("saves the customer once, marks the link used and stamps the CFDI", async () => {
    const { db, store } = await withRequest();
    const issued: string[] = [];
    const out = await submitInvoiceRequest(TOKEN, customer, {
      store,
      issue: async (id) => (issued.push(id), { outcome: "ISSUED" }),
      now: () => new Date(T0.getTime() + 60_000),
    });
    expect(out).toEqual({ ok: true, outcome: "ISSUED" });
    expect(issued).toEqual(["sale_1"]);
    expect(db.sales.get("sale_1")?.customer).toEqual(customer);
    expect(db.requests.get(TOKEN)?.usedAt).toBeInstanceOf(Date);
    expect(db.publicSales.get("sale_1")?.invoiceStatus).toBe("PENDING");
  });

  it("rejects a used token (double submit) without issuing again", async () => {
    const { db, store } = await withRequest();
    let calls = 0;
    const deps = {
      store,
      issue: async () => {
        calls++;
        db.sales.get("sale_1")!.invoiceStatus = "ISSUED";
        return { outcome: "ISSUED" };
      },
      now: () => T0,
    };
    await submitInvoiceRequest(TOKEN, customer, deps);
    const second = await submitInvoiceRequest(TOKEN, { ...customer, email: "otro@example.com" }, deps);
    expect(second).toEqual({ ok: false, reason: "USED" });
    expect(calls).toBe(1);
    expect(db.sales.get("sale_1")?.customer?.email).toBe("juan@example.com");
  });

  it("also rejects a second submit while the first invoice is still pending", async () => {
    const { store } = await withRequest();
    const deps = { store, issue: async () => ({ outcome: "PENDING" }), now: () => T0 };
    expect(await submitInvoiceRequest(TOKEN, customer, deps)).toEqual({ ok: true, outcome: "PENDING" });
    expect(await submitInvoiceRequest(TOKEN, customer, deps)).toEqual({ ok: false, reason: "USED" });
  });

  it("rejects an expired token", async () => {
    const { store } = await withRequest();
    const out = await submitInvoiceRequest(TOKEN, customer, {
      store,
      issue: async () => ({ outcome: "ISSUED" }),
      now: () => new Date(T0.getTime() + INVOICE_REQUEST_TTL_MS),
    });
    expect(out).toEqual({ ok: false, reason: "EXPIRED" });
  });

  it("rejects a token that doesn't exist or is malformed, without touching the store", async () => {
    const { store } = await withRequest();
    const deps = { store, issue: async () => ({ outcome: "ISSUED" }), now: () => T0 };
    expect(await submitInvoiceRequest("zzzzzzzzzzzzzzzzzzzzzzzz", customer, deps)).toEqual({ ok: false, reason: "NOT_FOUND" });
    expect(await submitInvoiceRequest("token-falso", customer, deps)).toEqual({ ok: false, reason: "NOT_FOUND" });
  });

  it("reopens the link only when the CFDI failed, so the customer can fix their data", async () => {
    const { db, store } = await withRequest();
    const failing = {
      store,
      issue: async () => {
        db.sales.get("sale_1")!.invoiceStatus = "FAILED";
        db.sales.get("sale_1")!.invoiceError = "El RFC no coincide con el nombre.";
        return { outcome: "FAILED", error: "El RFC no coincide con el nombre." };
      },
      now: () => T0,
    };
    expect(await submitInvoiceRequest(TOKEN, customer, failing)).toEqual({
      ok: true,
      outcome: "FAILED",
      error: "El RFC no coincide con el nombre.",
    });
    const state = requestState(db.requests.get(TOKEN)!, db.sales.get("sale_1")!, T0);
    expect(state).toMatchObject({ kind: "OPEN", retry: true });

    const fixed = { ...customer, legalName: "JUAN PÉREZ LÓPEZ" };
    const out = await submitInvoiceRequest(TOKEN, fixed, { store, issue: async () => ({ outcome: "ISSUED" }), now: () => T0 });
    expect(out).toEqual({ ok: true, outcome: "ISSUED" });
    expect(db.sales.get("sale_1")?.customer?.legalName).toBe("JUAN PÉREZ LÓPEZ");
    expect(db.sales.get("sale_1")?.invoiceError).toBeUndefined();
  });

  it("refuses a VENDOR sale or one that isn't paid", () => {
    const req = { saleId: "s", createdAt: T0, expiresAt: new Date(T0.getTime() + INVOICE_REQUEST_TTL_MS) };
    expect(redeemBlock(req, paidTable({ mode: "VENDOR" }), T0)).toBe("NOT_FOUND");
    expect(redeemBlock(req, paidTable({ status: "AMOUNT_MISMATCH" }), T0)).toBe("NOT_PAID");
  });
});

describe("requestState", () => {
  const req = { saleId: "sale_1", createdAt: T0, expiresAt: new Date(T0.getTime() + INVOICE_REQUEST_TTL_MS) };

  it("OPEN before use, EXPIRED after 24 h, NOT_FOUND without a request", () => {
    expect(requestState(req, paidTable(), T0)).toMatchObject({ kind: "OPEN", retry: false });
    expect(requestState(req, paidTable(), req.expiresAt).kind).toBe("EXPIRED");
    expect(requestState(null, null, T0).kind).toBe("NOT_FOUND");
  });

  it("DONE after use; downloads only once issued and within 30 days", () => {
    const used = { ...req, usedAt: T0 };
    expect(requestState(used, paidTable({ invoiceStatus: "PENDING" }), T0)).toMatchObject({ kind: "DONE", canDownload: false });
    expect(requestState(used, paidTable({ invoiceStatus: "ISSUED" }), req.expiresAt)).toMatchObject({ kind: "DONE", canDownload: true });
    const late = new Date(T0.getTime() + INVOICE_DOWNLOAD_WINDOW_MS);
    expect(requestState(used, paidTable({ invoiceStatus: "ISSUED" }), late)).toMatchObject({ kind: "DONE", canDownload: false });
  });
});

describe("handlePaymentEvent → onPaidRestaurant", () => {
  const event = (over: Partial<PeyPaymentEvent> = {}): PeyPaymentEvent => ({
    type: "codi.qr.payment_received",
    amount: 385.5,
    codiQrId: "35a13c183a",
    datePaid: 1790724818,
    numRef: "42",
    transactionId: "T1",
    metadata: { externalMetadata: { saleId: "sale_1" } },
    ...over,
  });
  const table = (over: Partial<MemSale> = {}): MemSale => ({
    status: "PENDING",
    amount: 385.5,
    mode: "RESTAURANT",
    hasCustomer: false,
    numRef: "42",
    codiQrId: "35a13c183a",
    ...over,
  });

  it("creates the invoice link once when a RESTAURANT sale is paid, and never invoices directly", async () => {
    const sales = { sale_1: table() };
    const { store } = memoryStore(sales);
    const links: string[] = [];
    const invoiced: string[] = [];
    const deps = {
      store,
      onPaidWithInvoice: async (id: string) => void invoiced.push(id),
      onPaidRestaurant: async (id: string) => void links.push(id),
    };
    expect((await handlePaymentEvent("m1", event(), deps)).result).toBe("PAID");
    await handlePaymentEvent("m2", event({ transactionId: "T2" }), deps); // second payment to the same QR
    expect(links).toEqual(["sale_1"]);
    expect(invoiced).toEqual([]);
  });

  it("skips VENDOR sales and amount mismatches", async () => {
    const vendor = { sale_1: table({ mode: "VENDOR", hasCustomer: true }) };
    const links: string[] = [];
    await handlePaymentEvent("m1", event(), { store: memoryStore(vendor).store, onPaidRestaurant: async (id) => void links.push(id) });
    const mismatch = { sale_1: table() };
    await handlePaymentEvent("m1", event({ amount: 1 }), {
      store: memoryStore(mismatch).store,
      onPaidRestaurant: async (id) => void links.push(id),
    });
    expect(links).toEqual([]);
  });

  it("a failing hook never reverts the payment", async () => {
    const sales = { sale_1: table() };
    const out = await handlePaymentEvent("m1", event(), {
      store: memoryStore(sales).store,
      onPaidRestaurant: async () => {
        throw new Error("firestore down");
      },
    });
    expect(out.result).toBe("PAID");
    expect(sales.sale_1.status).toBe("PAID");
  });
});
