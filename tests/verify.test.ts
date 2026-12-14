import { describe, expect, it, vi } from "vitest";
import type { CodiQrTransaction } from "@/lib/pey/types";
import { handlePaymentEvent } from "@/lib/sales/payments";
import { firstPaid, verifySalePayment, VERIFY_COOLDOWN_MS, type VerifyClaim, type VerifyDeps } from "@/lib/sales/verify";
import { memoryStore, type MemSale } from "./support/memory-payment-store";

const NOW = new Date("2026-12-09T02:00:00Z");
const PAID_AT = 1_796_781_000; // unix seconds

const sale = (over: Partial<MemSale> = {}): MemSale => ({
  status: "PENDING",
  amount: 150,
  mode: "VENDOR",
  hasCustomer: true,
  numRef: "42",
  codiQrId: "35a13c183a",
  ...over,
});

const tx = (over: Partial<CodiQrTransaction> = {}): CodiQrTransaction => ({
  id: "01M3QR8H0RH0XBCKYYD242YXNV",
  status: "PAID",
  amount: 150,
  datePaid: PAID_AT,
  ...over,
});

function setup(sales: Record<string, MemSale>, items: CodiQrTransaction[], expiresAt = new Date(NOW.getTime() + 600_000)) {
  const { store } = memoryStore(sales);
  const lastVerified = new Map<string, number>();
  const claimVerify: VerifyDeps["claimVerify"] = async (id, now, cooldownMs): Promise<VerifyClaim> => {
    const s = sales[id];
    if (!s) return { kind: "NOT_FOUND" };
    const view = { status: s.status, codiQrId: s.codiQrId, expiresAt };
    if (s.status !== "PENDING") return { kind: "OK", sale: view };
    const last = lastVerified.get(id);
    if (last !== undefined && now.getTime() - last < cooldownMs) return { kind: "TOO_SOON", retryAfterMs: cooldownMs - (now.getTime() - last) };
    lastVerified.set(id, now.getTime());
    return { kind: "OK", sale: view };
  };
  const listQrTransactions = vi.fn(async () => items);
  const invoiced: string[] = [];
  let clock = NOW;
  const deps: VerifyDeps = {
    claimVerify,
    applyPayment: store.applyPayment,
    listQrTransactions,
    onPaidWithInvoice: async (id) => void invoiced.push(id),
    now: () => clock,
  };
  return { store, deps, listQrTransactions, invoiced, tick: (ms: number) => (clock = new Date(clock.getTime() + ms)) };
}

describe("verifySalePayment", () => {
  it("marks a pending sale PAID from pey's lookup and invoices Mode A once", async () => {
    const sales = { s1: sale() };
    const { deps, listQrTransactions, invoiced } = setup(sales, [tx()]);

    const out = await verifySalePayment("s1", deps);

    expect(out).toEqual({ kind: "DONE", result: "PAID", status: "PAID", checkedPey: true });
    expect(listQrTransactions).toHaveBeenCalledExactlyOnceWith("35a13c183a");
    expect(sales.s1.status).toBe("PAID");
    expect(sales.s1.payment?.paidAt.getTime()).toBe(PAID_AT * 1000);
    expect(sales.s1.payment?.source).toBe("VERIFY");
    expect(invoiced).toEqual(["s1"]);
  });

  it("does not call pey for a sale that is already settled", async () => {
    const { deps, listQrTransactions } = setup({ s1: sale({ status: "PAID" }) }, [tx()]);
    const out = await verifySalePayment("s1", deps);
    expect(out).toEqual({ kind: "DONE", result: "ALREADY_SETTLED", status: "PAID", checkedPey: false });
    expect(listQrTransactions).not.toHaveBeenCalled();
  });

  it("keeps the sale pending when pey has no paid transaction", async () => {
    const sales = { s1: sale() };
    const { deps } = setup(sales, [tx({ status: "PENDING", datePaid: undefined })]);
    const out = await verifySalePayment("s1", deps);
    expect(out).toEqual({ kind: "DONE", result: "NOT_PAID_YET", status: "PENDING", checkedPey: true });
    expect(sales.s1.status).toBe("PENDING");
  });

  it("does not call pey once the QR expired (a new charge is needed)", async () => {
    const sales = { s1: sale() };
    const { deps, listQrTransactions } = setup(sales, [tx()], new Date(NOW.getTime() - 1));
    const out = await verifySalePayment("s1", deps);
    expect(out).toEqual({ kind: "DONE", result: "EXPIRED", status: "EXPIRED", checkedPey: false });
    expect(listQrTransactions).not.toHaveBeenCalled();
    expect(sales.s1.status).toBe("PENDING");
  });

  it("enforces the cooldown between checks of the same sale", async () => {
    const { deps, listQrTransactions, tick } = setup({ s1: sale() }, []);
    await verifySalePayment("s1", deps);
    tick(5_000);
    const again = await verifySalePayment("s1", deps);
    expect(again).toEqual({ kind: "TOO_SOON", retryAfterSec: (VERIFY_COOLDOWN_MS - 5_000) / 1000 });
    expect(listQrTransactions).toHaveBeenCalledTimes(1);
    tick(VERIFY_COOLDOWN_MS);
    await verifySalePayment("s1", deps);
    expect(listQrTransactions).toHaveBeenCalledTimes(2);
  });

  it("flags a different amount and does not invoice", async () => {
    const sales = { s1: sale() };
    const { deps, invoiced } = setup(sales, [tx({ amount: 149 })]);
    const out = await verifySalePayment("s1", deps);
    expect(out.kind === "DONE" && out.status).toBe("AMOUNT_MISMATCH");
    expect(invoiced).toEqual([]);
  });

  it("creates the Modo B invoice link when a RESTAURANT sale is found paid (and only then)", async () => {
    const sales = { s1: sale({ mode: "RESTAURANT", hasCustomer: false }) };
    const { deps, invoiced, tick } = setup(sales, [tx()]);
    const links: string[] = [];
    deps.onPaidRestaurant = async (id) => void links.push(id);

    const out = await verifySalePayment("s1", deps);
    expect(out.kind === "DONE" && out.result).toBe("PAID");
    expect(links).toEqual(["s1"]);
    expect(invoiced).toEqual([]);

    // Already settled: no second link.
    tick(VERIFY_COOLDOWN_MS);
    await verifySalePayment("s1", deps);
    expect(links).toEqual(["s1"]);
  });

  it("keeps the sale PAID when creating the Modo B link fails", async () => {
    const sales = { s1: sale({ mode: "RESTAURANT", hasCustomer: false }) };
    const { deps } = setup(sales, [tx()]);
    deps.onPaidRestaurant = async () => {
      throw new Error("firestore down");
    };
    const out = await verifySalePayment("s1", deps);
    expect(out).toEqual({ kind: "DONE", result: "PAID", status: "PAID", checkedPey: true });
    expect(sales.s1.status).toBe("PAID");
  });

  it("does not create a Modo B link for a VENDOR sale", async () => {
    const { deps } = setup({ s1: sale() }, [tx()]);
    const links: string[] = [];
    deps.onPaidRestaurant = async (id) => void links.push(id);
    await verifySalePayment("s1", deps);
    expect(links).toEqual([]);
  });

  it("answers NOT_FOUND for an unknown sale and NO_QR without a QR id", async () => {
    const { deps } = setup({ s2: sale({ codiQrId: "" }) }, []);
    expect(await verifySalePayment("nope", deps)).toEqual({ kind: "NOT_FOUND" });
    const out = await verifySalePayment("s2", deps);
    expect(out.kind === "DONE" && out.result).toBe("NO_QR");
  });
});

describe("verify + webhook are idempotent together", () => {
  const webhookEvent = {
    type: "codi.qr.payment_received",
    amount: 150,
    codiQrId: "35a13c183a",
    datePaid: PAID_AT,
    numRef: "42",
    transactionId: "01M3QR8H0RH0XBCKYYD242YXNV",
    metadata: { externalMetadata: { saleId: "s1" } },
  };

  it("webhook after verify: no extra payment, no second invoice", async () => {
    const sales = { s1: sale() };
    const { store, deps, invoiced } = setup(sales, [tx()]);
    await verifySalePayment("s1", deps);
    const hook = await handlePaymentEvent("msg_1", webhookEvent, { store, onPaidWithInvoice: deps.onPaidWithInvoice });
    expect(hook.result).toBe("ALREADY_APPLIED");
    expect(sales.s1.extraPayments).toBeUndefined();
    expect(invoiced).toEqual(["s1"]);
  });

  it("webhook after verify with a different id format still matches by paid second + amount", async () => {
    const sales = { s1: sale() };
    const { store, deps } = setup(sales, [tx({ id: "other-id-shape" })]);
    await verifySalePayment("s1", deps);
    const hook = await handlePaymentEvent("msg_1", webhookEvent, { store });
    expect(hook.result).toBe("ALREADY_APPLIED");
    expect(sales.s1.extraPayments).toBeUndefined();
  });

  it("verify after webhook (race): the sale is settled, nothing changes", async () => {
    const sales = { s1: sale() };
    const { store, deps, listQrTransactions } = setup(sales, [tx()]);
    await handlePaymentEvent("msg_1", webhookEvent, { store });
    const out = await verifySalePayment("s1", deps);
    expect(out).toEqual({ kind: "DONE", result: "ALREADY_SETTLED", status: "PAID", checkedPey: false });
    expect(listQrTransactions).not.toHaveBeenCalled();
  });
});

describe("firstPaid", () => {
  it("picks the oldest PAID item and ignores unknown statuses", () => {
    const items = [tx({ id: "b", datePaid: PAID_AT + 10 }), tx({ id: "x", status: "WEIRD" }), tx({ id: "a" })];
    expect(firstPaid(items)?.id).toBe("a");
    expect(firstPaid([tx({ status: "PENDING" })])).toBeNull();
  });
});
