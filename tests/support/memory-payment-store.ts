import {
  decidePayment,
  type Payment,
  type PaymentResult,
  type PaymentStore,
  type SaleSnapshot,
} from "@/lib/sales/payments";

// Test-only in-memory store (CLAUDE.md: fakes live only in tests). Mirrors firestore-payment-store.

export interface MemSale extends SaleSnapshot {
  numRef: string;
  codiQrId: string;
  paidAmount?: number;
  extraPayments?: number;
  payment?: Payment;
}

export function memoryStore(sales: Record<string, MemSale>) {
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
      const snapshot: SaleSnapshot = {
        status: sale.status,
        amount: sale.amount,
        mode: sale.mode,
        hasCustomer: sale.hasCustomer,
        peyTransactionId: sale.payment?.transactionId ?? null,
        paidAtMs: sale.payment?.paidAt.getTime() ?? null,
        paidAmount: sale.paidAmount ?? null,
        paidVia: sale.payment ? (sale.payment.source ?? "WEBHOOK") : null,
      };
      const decision = decidePayment(snapshot, payment);
      if (decision.kind === "PAID" || decision.kind === "AMOUNT_MISMATCH") {
        sale.status = decision.kind;
        sale.paidAmount = payment.amount;
        sale.payment = payment;
      } else if (decision.kind === "DUPLICATE_PAYMENT") {
        sale.extraPayments = (sale.extraPayments ?? 0) + 1;
      }
      return { decision, sale: snapshot };
    },
  };
  return { store, events };
}

