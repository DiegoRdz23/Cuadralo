import { collection, orderBy, query, Timestamp, where, type Firestore, type Query } from "firebase/firestore";

/**
 * The seller panel's sales query: the signed-in account's own sales since `sinceMs`, newest first.
 *
 * firestore.rules only lets an account read sales whose `createdBy` is its own uid, and rules are
 * not filters, so the `createdBy` equality must stay in the query or Firestore rejects it.
 * Needs the composite index in firestore.indexes.json (createdBy ASC, createdAt DESC).
 */
export function panelSalesQuery(db: Firestore, uid: string, sinceMs: number): Query {
  return query(
    collection(db, "sales"),
    where("createdBy", "==", uid),
    where("createdAt", ">=", Timestamp.fromMillis(sinceMs)),
    orderBy("createdAt", "desc"),
  );
}
