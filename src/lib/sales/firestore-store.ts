import "server-only";
import type { Firestore } from "firebase-admin/firestore";
import { nextNumRef } from "./numref";
import type { SalesStore } from "./service";

export function firestoreSalesStore(db: Firestore): SalesStore {
  return {
    newSaleId: () => db.collection("sales").doc().id,

    async reserveNumRef() {
      const ref = db.collection("counters").doc("sales");
      const n = await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const next = nextNumRef(snap.exists ? (snap.get("next") as number | undefined) : 0);
        tx.set(ref, { next }, { merge: true });
        return next;
      });
      return String(n);
    },

    async saveSale(sale, pub) {
      const batch = db.batch();
      batch.set(db.collection("sales").doc(sale.id), sale);
      batch.set(db.collection("publicSales").doc(sale.id), pub);
      await batch.commit();
    },
  };
}
