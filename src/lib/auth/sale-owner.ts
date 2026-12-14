import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import { AuthError } from "./seller";

/** True when `sale` exists and was created by `uid` (same check as firestore.rules for the panel). */
export function isSaleOwner(sale: { createdBy?: unknown } | undefined, uid: string): boolean {
  return !!sale && typeof sale.createdBy === "string" && sale.createdBy === uid;
}

/**
 * Server routes bypass firestore.rules (firebase-admin), so they repeat the panel's rule:
 * a seller only acts on its own sales. Someone else's sale answers 404, same as a missing one,
 * so the route never confirms that the id exists.
 */
export async function requireOwnSale(saleId: string, uid: string): Promise<void> {
  const snap = await adminDb().collection("sales").doc(saleId).get();
  if (!isSaleOwner(snap.data(), uid)) throw new AuthError(404, "No encontramos esa venta.");
}
