import "server-only";
import { FieldValue, Timestamp, type Firestore } from "firebase-admin/firestore";
import { decidePayment, type PaymentStore, type SaleSnapshot } from "./payments";
import type { SaleMode, SaleStatus } from "./types";

export function firestorePaymentStore(db: Firestore): PaymentStore {
  const events = db.collection("webhookEvents");
  const sales = db.collection("sales");
  const publicSales = db.collection("publicSales");

  return {
    async claimEvent(webhookId, type) {
      try {
        // create() fails if the doc exists: that is the idempotency guard.
        await events.doc(webhookId).create({ type, receivedAt: FieldValue.serverTimestamp(), result: "PROCESSING" });
        return true;
      } catch (e) {
        if ((e as { code?: number }).code === 6 /* ALREADY_EXISTS */) return false;
        throw e;
      }
    },

    async releaseEvent(webhookId) {
      await events.doc(webhookId).delete();
    },

    async finishEvent(webhookId, result, saleId) {
      await events.doc(webhookId).update({ result, saleId: saleId ?? null });
    },

    async findSaleId({ saleId, numRef, codiQrId }) {
      if (saleId) {
        const snap = await sales.doc(saleId).get();
        if (snap.exists) return snap.id;
      }
      if (codiQrId) {
        const q = await sales.where("codiQrId", "==", codiQrId).limit(1).get();
        if (!q.empty) return q.docs[0].id;
      }
      if (numRef) {
        // numRef wraps after 9,999,999: pick the newest match. Sorted in memory to avoid a composite index.
        const q = await sales.where("numRef", "==", numRef).limit(10).get();
        const newest = q.docs.sort((a, b) => b.get("createdAt").toMillis() - a.get("createdAt").toMillis())[0];
        if (newest) return newest.id;
      }
      return null;
    },

    async applyPayment(saleId, payment) {
      return db.runTransaction(async (tx) => {
        const ref = sales.doc(saleId);
        const snap = await tx.get(ref);
        if (!snap.exists) return null;

        const sale: SaleSnapshot = {
          status: snap.get("status") as SaleStatus,
          amount: Number(snap.get("amount")),
          mode: snap.get("mode") as SaleMode,
          hasCustomer: Boolean(snap.get("customer")),
        };
        const decision = decidePayment(sale, payment);
        const pubRef = publicSales.doc(saleId);
        const paidAt = Timestamp.fromDate(payment.paidAt);

        if (decision.kind === "PAID") {
          tx.update(ref, {
            status: "PAID",
            paidAt,
            paidAmount: payment.amount,
            peyTransactionId: payment.transactionId,
          });
          tx.update(pubRef, { status: "PAID", paidAt });
        } else if (decision.kind === "AMOUNT_MISMATCH") {
          tx.update(ref, {
            status: "AMOUNT_MISMATCH",
            paidAt,
            paidAmount: payment.amount,
            peyTransactionId: payment.transactionId,
          });
          tx.update(pubRef, { status: "AMOUNT_MISMATCH" });
        } else {
          tx.update(ref, { extraPayments: FieldValue.increment(1) });
        }
        return { decision, sale };
      });
    },
  };
}
