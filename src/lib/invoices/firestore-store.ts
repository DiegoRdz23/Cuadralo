import "server-only";
import { FieldValue, Timestamp, type DocumentSnapshot, type Firestore } from "firebase-admin/firestore";
import type { InvoiceableSale, InvoiceStore, SaleInvoice } from "./service";
import { RESEND_COOLDOWN_MS, invoiceSkipReason, resendBlock } from "./service";

function toDate(v: unknown): Date | undefined {
  if (v instanceof Timestamp) return v.toDate();
  if (v instanceof Date) return v;
  return undefined;
}

function readSale(snap: DocumentSnapshot): InvoiceableSale | null {
  if (!snap.exists) return null;
  const d = snap.data() ?? {};
  const inv = (d.invoice ?? {}) as Record<string, unknown>;
  const invoice: SaleInvoice = {
    ...(inv as Partial<SaleInvoice>),
    status: (inv.status as SaleInvoice["status"]) ?? "NOT_REQUESTED",
    lockedUntil: toDate(inv.lockedUntil),
    issuedAt: toDate(inv.issuedAt),
    emailedAt: toDate(inv.emailedAt),
    resentAt: toDate(inv.resentAt),
    updatedAt: toDate(inv.updatedAt),
  };
  return {
    id: snap.id,
    mode: d.mode,
    status: d.status,
    concept: d.concept,
    amount: d.amount,
    ...(typeof d.paidAmount === "number" ? { paidAmount: d.paidAmount } : {}),
    ...(d.customer ? { customer: d.customer } : {}),
    invoice,
  };
}

/** Firestore rejects `undefined`; drop those keys. */
function compact<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}

export function firestoreInvoiceStore(db: Firestore): InvoiceStore {
  const sales = db.collection("sales");
  const publicSales = db.collection("publicSales");

  return {
    async getSale(saleId) {
      return readSale(await sales.doc(saleId).get());
    },

    async claim(saleId, now, leaseMs) {
      const ref = sales.doc(saleId);
      return db.runTransaction(async (tx) => {
        const sale = readSale(await tx.get(ref));
        const skip = invoiceSkipReason(sale, now);
        if (skip || !sale) return { claimed: false as const, outcome: skip ?? "NOT_FOUND" };
        const lockedUntil = new Date(now.getTime() + leaseMs);
        tx.update(ref, { "invoice.lockedUntil": lockedUntil });
        return { claimed: true as const, sale: { ...sale, invoice: { ...sale.invoice, lockedUntil } } };
      });
    },

    async saveInvoice(saleId, invoice) {
      const { lockedUntil: _released, ...rest } = invoice;
      void _released;
      const batch = db.batch();
      batch.update(sales.doc(saleId), { invoice: compact(rest) });
      // Public mirror: status only (no tax data, no ids).
      batch.set(publicSales.doc(saleId), { invoiceStatus: invoice.status }, { merge: true });
      await batch.commit();
    },

    async claimResend(saleId, now, cooldownMs = RESEND_COOLDOWN_MS) {
      const ref = sales.doc(saleId);
      return db.runTransaction(async (tx) => {
        const sale = readSale(await tx.get(ref));
        const block = resendBlock(sale, now, cooldownMs);
        if (block || !sale?.invoice.providerId || !sale.customer?.email) {
          return { claimed: false as const, ...(block ?? { reason: "NOT_FOUND" as const }) };
        }
        tx.update(ref, { "invoice.resentAt": now });
        return { claimed: true as const, providerId: sale.invoice.providerId, email: sale.customer.email };
      });
    },

    async markEmailed(saleId, emailedAt) {
      await sales.doc(saleId).update({ "invoice.emailedAt": emailedAt, "invoice.emailError": FieldValue.delete() });
    },
  };
}
