import { Webhook } from "standardwebhooks";
import { describe, expect, it } from "vitest";
import { verifyPeyWebhook, WebhookSignatureError, type PeyPaymentEvent } from "@/lib/pey/webhook";
import { decidePayment, handlePaymentEvent, type Payment, type PaymentStore, type SaleSnapshot } from "@/lib/sales/payments";
import { memoryStore, type MemSale } from "./support/memory-payment-store";

// Test-only secret and in-memory store (CLAUDE.md: fakes live only in tests).
const SECRET = "whsec_" + Buffer.from("cuadralo-test-secret-0123456789").toString("base64");

function signed(event: object, id = "msg_1", secret = SECRET) {
  const raw = JSON.stringify(event);
  const ts = new Date();
  const signature = new Webhook(secret).sign(id, ts, raw);
  const headers = new Headers({
    "webhook-id": id,
    "webhook-timestamp": String(Math.floor(ts.getTime() / 1000)),
    "webhook-signature": signature,
  });
  return { raw, headers };
}

const paidEvent = (over: Partial<PeyPaymentEvent> = {}): PeyPaymentEvent => ({
  type: "codi.qr.payment_received",
  amount: 150,
  codiQrId: "35a13c183a",
  datePaid: 1790724818,
  numRef: "42",
  transactionId: "01M3QR8H0RH0XBCKYYD242YXNV",
  metadata: {
    clabe: "000000000000000000",
    trackingKey: "0192191042",
    externalMetadata: { saleId: "sale_1" },
  },
  ...over,
});

const vendorSale = (over: Partial<MemSale> = {}): MemSale => ({
  status: "PENDING",
  amount: 150,
  mode: "VENDOR",
  hasCustomer: true,
  numRef: "42",
  codiQrId: "35a13c183a",
  ...over,
});

describe("verifyPeyWebhook", () => {
  it("accepts a valid Standard Webhooks signature and returns the webhook-id", () => {
    const { raw, headers } = signed(paidEvent(), "msg_ok");
    const out = verifyPeyWebhook(raw, headers, SECRET);
    expect(out.webhookId).toBe("msg_ok");
    expect(out.event.codiQrId).toBe("35a13c183a");
  });

  it("rejects a tampered body", () => {
    const { headers } = signed(paidEvent());
    const tampered = JSON.stringify(paidEvent({ amount: 1 }));
    expect(() => verifyPeyWebhook(tampered, headers, SECRET)).toThrow(WebhookSignatureError);
  });

  it("rejects a different secret and missing headers", () => {
    const other = "whsec_" + Buffer.from("another-secret-abcdefghijklmn").toString("base64");
    const { raw, headers } = signed(paidEvent(), "msg_x", other);
    expect(() => verifyPeyWebhook(raw, headers, SECRET)).toThrow(WebhookSignatureError);
    expect(() => verifyPeyWebhook(raw, new Headers(), SECRET)).toThrow(WebhookSignatureError);
  });
});

describe("handlePaymentEvent", () => {
  it("marks a pending Mode A sale as PAID and triggers the invoice hook once", async () => {
    const sales = { sale_1: vendorSale() };
    const { store, events } = memoryStore(sales);
    const invoiced: string[] = [];

    const out = await handlePaymentEvent("msg_1", paidEvent(), {
      store,
      onPaidWithInvoice: async (id) => void invoiced.push(id),
    });

    expect(out).toEqual({ result: "PAID", saleId: "sale_1" });
    expect(sales.sale_1.status).toBe("PAID");
    expect(sales.sale_1.payment?.paidAt.toISOString()).toBe(new Date(1790724818 * 1000).toISOString());
    expect(invoiced).toEqual(["sale_1"]);
    expect(events.get("msg_1")?.result).toBe("PAID");
  });

  it("never keeps bank data from the payload (§8.4)", async () => {
    const sales = { sale_1: vendorSale() };
    const { store } = memoryStore(sales);
    await handlePaymentEvent("msg_1", paidEvent(), { store });
    const kept = JSON.stringify(sales.sale_1.payment);
    expect(kept).not.toContain("clabe");
    expect(kept).not.toContain("0192191042");
  });

  it("ignores a repeated webhook-id without touching the sale", async () => {
    const sales = { sale_1: vendorSale() };
    const { store } = memoryStore(sales);
    const invoiced: string[] = [];
    const deps = { store, onPaidWithInvoice: async (id: string) => void invoiced.push(id) };

    await handlePaymentEvent("msg_1", paidEvent(), deps);
    const again = await handlePaymentEvent("msg_1", paidEvent(), deps);

    expect(again.result).toBe("DUPLICATE_EVENT");
    expect(sales.sale_1.extraPayments).toBeUndefined();
    expect(invoiced).toHaveLength(1);
  });

  it("counts a second payment to the same QR as extra and does not invoice twice", async () => {
    const sales = { sale_1: vendorSale() };
    const { store } = memoryStore(sales);
    const invoiced: string[] = [];
    const deps = { store, onPaidWithInvoice: async (id: string) => void invoiced.push(id) };

    await handlePaymentEvent("msg_1", paidEvent(), deps);
    const second = await handlePaymentEvent("msg_2", paidEvent({ transactionId: "T2" }), deps);

    expect(second.result).toBe("DUPLICATE_PAYMENT");
    expect(sales.sale_1.extraPayments).toBe(1);
    expect(invoiced).toHaveLength(1);
  });

  it("flags a different amount as AMOUNT_MISMATCH and does not invoice", async () => {
    const sales = { sale_1: vendorSale() };
    const { store } = memoryStore(sales);
    const invoiced: string[] = [];

    const out = await handlePaymentEvent("msg_1", paidEvent({ amount: 149.99 }), {
      store,
      onPaidWithInvoice: async (id) => void invoiced.push(id),
    });

    expect(out.result).toBe("AMOUNT_MISMATCH");
    expect(sales.sale_1.status).toBe("AMOUNT_MISMATCH");
    expect(invoiced).toEqual([]);
  });

  it("falls back to numRef/codiQrId when externalMetadata is missing", async () => {
    const sales = { sale_9: vendorSale({ numRef: "77", codiQrId: "abc" }) };
    const { store } = memoryStore(sales);
    const out = await handlePaymentEvent("msg_1", paidEvent({ numRef: "77", codiQrId: "abc", metadata: {} }), { store });
    expect(out).toEqual({ result: "PAID", saleId: "sale_9" });
  });

  it("answers SALE_NOT_FOUND for an unknown sale", async () => {
    const { store, events } = memoryStore({});
    const out = await handlePaymentEvent("msg_1", paidEvent({ numRef: "999", codiQrId: "zzz", metadata: {} }), { store });
    expect(out.result).toBe("SALE_NOT_FOUND");
    expect(events.get("msg_1")?.result).toBe("SALE_NOT_FOUND");
  });

  it("ignores non-payment event types", async () => {
    const sales = { sale_1: vendorSale() };
    const { store } = memoryStore(sales);
    const out = await handlePaymentEvent("msg_1", paidEvent({ type: "codi.qr.created" }), { store });
    expect(out.result).toBe("IGNORED_TYPE");
    expect(sales.sale_1.status).toBe("PENDING");
  });

  it("keeps the sale PAID when the invoice hook fails", async () => {
    const sales = { sale_1: vendorSale() };
    const { store } = memoryStore(sales);
    const out = await handlePaymentEvent("msg_1", paidEvent(), {
      store,
      onPaidWithInvoice: async () => {
        throw new Error("facturapi down");
      },
    });
    expect(out.result).toBe("PAID");
    expect(sales.sale_1.status).toBe("PAID");
  });

  it("does not invoice Mode A sales without tax data, nor restaurant sales", async () => {
    const sales = {
      sale_1: vendorSale({ hasCustomer: false }),
      sale_2: vendorSale({ mode: "RESTAURANT", hasCustomer: false, numRef: "43", codiQrId: "r1" }),
    };
    const { store } = memoryStore(sales);
    const invoiced: string[] = [];
    const deps = { store, onPaidWithInvoice: async (id: string) => void invoiced.push(id) };
    await handlePaymentEvent("msg_1", paidEvent(), deps);
    await handlePaymentEvent("msg_2", paidEvent({ numRef: "43", codiQrId: "r1", metadata: { externalMetadata: { saleId: "sale_2" } } }), deps);
    expect(invoiced).toEqual([]);
  });

  it("releases the claim when the store fails, so pey's retry can be processed", async () => {
    const sales = { sale_1: vendorSale() };
    const { store, events } = memoryStore(sales);
    const failing: PaymentStore = { ...store, applyPayment: async () => Promise.reject(new Error("firestore down")) };

    await expect(handlePaymentEvent("msg_1", paidEvent(), { store: failing })).rejects.toThrow("firestore down");
    expect(events.has("msg_1")).toBe(false);

    const retry = await handlePaymentEvent("msg_1", paidEvent(), { store });
    expect(retry.result).toBe("PAID");
  });
});

describe("decidePayment: same transfer reported twice", () => {
  const paidSale = (over: Partial<SaleSnapshot> = {}): SaleSnapshot => ({
    status: "PAID",
    amount: 150,
    mode: "VENDOR",
    hasCustomer: true,
    peyTransactionId: "T1",
    paidAtMs: 1790724818_000,
    paidAmount: 150,
    paidVia: "WEBHOOK",
    ...over,
  });
  const payment = (over: Partial<Payment> = {}): Payment => ({
    transactionId: "T1",
    amount: 150,
    paidAt: new Date(1790724818_000),
    codiQrId: "35a13c183a",
    numRef: null,
    ...over,
  });

  it("is ALREADY_APPLIED when the transaction id matches", () => {
    expect(decidePayment(paidSale(), payment({ source: "VERIFY" }))).toEqual({ kind: "ALREADY_APPLIED" });
  });

  it("matches by paid second + amount only when one side came from Verificar pago", () => {
    expect(decidePayment(paidSale({ paidVia: "VERIFY", peyTransactionId: "X" }), payment())).toEqual({ kind: "ALREADY_APPLIED" });
    expect(decidePayment(paidSale(), payment({ transactionId: "T2" }))).toEqual({ kind: "DUPLICATE_PAYMENT" });
  });

  it("is DUPLICATE_PAYMENT for a later transfer even from Verificar pago", () => {
    const later = payment({ transactionId: "T2", paidAt: new Date(1790724900_000), source: "VERIFY" });
    expect(decidePayment(paidSale(), later)).toEqual({ kind: "DUPLICATE_PAYMENT" });
  });
});
