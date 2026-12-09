import "server-only";
import { FieldValue, Timestamp, type Firestore } from "firebase-admin/firestore";
import { decidePayment, type PaymentStore, type SaleSnapshot } from "./payments";
import type { SaleMode, SaleStatus } from "./types";
import type { VerifyClaim, VerifyDeps } from "./verify";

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
          peyTransactionId: (snap.get("peyTransactionId") as string | undefined) ?? null,
          paidAtMs: (snap.get("paidAt") as Timestamp | undefined)?.toMillis() ?? null,
          paidAmount: typeof snap.get("paidAmount") === "number" ? (snap.get("paidAmount") as number) : null,
          paidVia: (snap.get("paidVia") as SaleSnapshot["paidVia"] | undefined) ?? null,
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
            paidVia: payment.source ?? "WEBHOOK",
          });
          tx.update(pubRef, { status: "PAID", paidAt });
        } else if (decision.kind === "AMOUNT_MISMATCH") {
          tx.update(ref, {
            status: "AMOUNT_MISMATCH",
            paidAt,
            paidAmount: payment.amount,
            peyTransactionId: payment.transactionId,
            paidVia: payment.source ?? "WEBHOOK",
          });
          tx.update(pubRef, { status: "AMOUNT_MISMATCH" });
        } else if (decision.kind === "DUPLICATE_PAYMENT") {
          tx.update(ref, { extraPayments: FieldValue.increment(1) });
        }
        // ALREADY_APPLIED: the same transfer reported again (webhook + "Verificar pago"): nothing to write.
        return { decision, sale };
      });
    },
  };
}

/** claimVerify for "Verificar pago": cooldown stamped in a transaction so two tabs can't both call pey. */
export function firestoreVerifyClaim(db: Firestore): VerifyDeps["claimVerify"] {
  const sales = db.collection("sales");
  return (saleId, now, cooldownMs) =>
    db.runTransaction(async (tx): Promise<VerifyClaim> => {
      const ref = sales.doc(saleId);
      const snap = await tx.get(ref);
      if (!snap.exists) return { kind: "NOT_FOUND" };

      const sale = {
        status: snap.get("status") as SaleStatus,
        codiQrId: (snap.get("codiQrId") as string | undefined) ?? null,
        expiresAt: (snap.get("expiresAt") as Timestamp).toDate(),
      };
      if (sale.status !== "PENDING") return { kind: "OK", sale };

      const last = (snap.get("lastVerifiedAt") as Timestamp | undefined)?.toMillis();
      if (last !== undefined && now.getTime() - last < cooldownMs) {
        return { kind: "TOO_SOON", retryAfterMs: cooldownMs - (now.getTime() - last) };
      }
      tx.update(ref, { lastVerifiedAt: Timestamp.fromDate(now) });
      return { kind: "OK", sale };
    });
}
