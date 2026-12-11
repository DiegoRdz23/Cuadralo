import "server-only";
import { FieldValue, Timestamp, type DocumentSnapshot, type Firestore } from "firebase-admin/firestore";
import type { InvoiceRequestRecord, InvoiceRequestStore, RequestSale } from "./service";
import { redeemBlock } from "./service";

function toDate(v: unknown): Date | undefined {
  if (v instanceof Timestamp) return v.toDate();
  if (v instanceof Date) return v;
  return undefined;
}

function readRequest(snap: DocumentSnapshot): InvoiceRequestRecord | null {
  if (!snap.exists) return null;
  const d = snap.data() ?? {};
  const createdAt = toDate(d.createdAt);
  const expiresAt = toDate(d.expiresAt);
  if (typeof d.saleId !== "string" || !createdAt || !expiresAt) return null;
  const usedAt = toDate(d.usedAt);
  return { saleId: d.saleId, createdAt, expiresAt, ...(usedAt ? { usedAt } : {}) };
}

function readSale(snap: DocumentSnapshot): RequestSale | null {
  if (!snap.exists) return null;
  const d = snap.data() ?? {};
  return {
    mode: d.mode,
    status: d.status,
    concept: d.concept,
    amount: d.amount,
    invoiceStatus: d.invoice?.status ?? "NOT_REQUESTED",
    ...(typeof d.invoice?.error === "string" ? { invoiceError: d.invoice.error } : {}),
  };
}

export function firestoreInvoiceRequestStore(db: Firestore): InvoiceRequestStore {
  const requests = db.collection("invoiceRequests");
  const sales = db.collection("sales");
  const publicSales = db.collection("publicSales");

  return {
    async create(saleId, token, now, expiresAt) {
      const pubRef = publicSales.doc(saleId);
      return db.runTransaction(async (tx) => {
        const pub = await tx.get(pubRef);
        const existing = pub.get("invoiceLinkToken");
        if (typeof existing === "string" && existing) return existing;
        tx.create(requests.doc(token), { saleId, createdAt: now, expiresAt });
        tx.set(pubRef, { invoiceLinkToken: token }, { merge: true });
        return token;
      });
    },

    async read(token) {
      const req = readRequest(await requests.doc(token).get());
      if (!req) return { req: null, sale: null };
      return { req, sale: readSale(await sales.doc(req.saleId).get()) };
    },

    async redeem(token, customer, now) {
      const reqRef = requests.doc(token);
      return db.runTransaction(async (tx) => {
        const req = readRequest(await tx.get(reqRef));
        const saleRef = req ? sales.doc(req.saleId) : null;
        const sale = saleRef ? readSale(await tx.get(saleRef)) : null;
        const block = redeemBlock(req, sale, now);
        if (block || !req || !saleRef) return { ok: false as const, reason: block ?? "NOT_FOUND" };

        tx.update(saleRef, {
          customer,
          "invoice.status": "PENDING",
          "invoice.error": FieldValue.delete(),
          "invoice.updatedAt": now,
        });
        tx.update(reqRef, { usedAt: now });
        tx.set(publicSales.doc(req.saleId), { invoiceStatus: "PENDING" }, { merge: true });
        return { ok: true as const, saleId: req.saleId };
      });
    },
  };
}
