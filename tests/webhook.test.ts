import { Webhook } from "standardwebhooks";
import { describe, expect, it } from "vitest";
import { verifyPeyWebhook, WebhookSignatureError, type PeyPaymentEvent } from "@/lib/pey/webhook";
import {
  decidePayment,
  handlePaymentEvent,
  type Payment,
  type PaymentResult,
  type PaymentStore,
  type SaleSnapshot,
} from "@/lib/sales/payments";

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

interface MemSale extends SaleSnapshot {
  numRef: string;
  codiQrId: string;
  paidAmount?: number;
  extraPayments?: number;
  payment?: Payment;
}

function memoryStore(sales: Record<string, MemSale>) {
  const events = new Map<string, { type: string; result?: PaymentResult; saleId?: string | null }>();
  const store: PaymentStore = {
    async claimEvent(id, type) {
      if (events.has(id)) return false;
      events.set(id, { type });
      return true;
    },
    async releaseEvent(id) {
      events.delete(id);
    },
    async finishEvent(id, result, saleId) {
      events.set(id, { ...events.get(id)!, result, saleId });
    },
    async findSaleId({ saleId, numRef, codiQrId }) {
      if (saleId && sales[saleId]) return saleId;
      const hit = Object.entries(sales).find(([, s]) => (codiQrId && s.codiQrId === codiQrId) || s.numRef === numRef);
      return hit ? hit[0] : null;
    },
    async applyPayment(saleId, payment) {
      const sale = sales[saleId];
      if (!sale) return null;
      const snapshot = { status: sale.status, amount: sale.amount, mode: sale.mode, hasCustomer: sale.hasCustomer };
      const decision = decidePayment(snapshot, payment);
      if (decision.kind === "PAID" || decision.kind === "AMOUNT_MISMATCH") {
        sale.status = decision.kind;
        sale.paidAmount = payment.amount;
        sale.payment = payment;
      } else {
        sale.extraPayments = (sale.extraPayments ?? 0) + 1;
      }
      return { decision, sale: snapshot };
    },
  };
  return { store, events };
}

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
