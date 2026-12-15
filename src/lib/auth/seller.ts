import "server-only";
import { appEnv, firebaseAdminEnv } from "@/env";
import { canChargeWith } from "@/lib/auth/charge-access";
import { verifyFirebaseIdToken } from "@/lib/auth/firebase-token";

export class AuthError extends Error {
  constructor(
    public readonly status: 401 | 403 | 404,
    message: string,
  ) {
    super(message);
  }
}

/** Verifies the Firebase ID token from `Authorization: Bearer …`. Any signed-in account passes. */
export async function requireSession(req: Request): Promise<{ uid: string; email?: string }> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) throw new AuthError(401, "Inicia sesión para continuar.");

  let decoded;
  try {
    decoded = await verifyFirebaseIdToken(token, firebaseAdminEnv().FIREBASE_PROJECT_ID);
  } catch {
    throw new AuthError(401, "Tu sesión expiró. Vuelve a iniciar sesión.");
  }
  return { uid: decoded.uid, email: decoded.email?.toLowerCase() };
}

/** Whether this account may create charges (SELLER_EMAILS allowlist). */
export function sellerCanCharge(email: string | undefined): boolean {
  return canChargeWith(email, appEnv().SELLER_EMAILS);
}

/** Verifies the Firebase ID token and the seller allowlist. */
export async function requireSeller(req: Request): Promise<{ uid: string; email?: string }> {
  const session = await requireSession(req);
  if (!sellerCanCharge(session.email)) {
    throw new AuthError(403, "Esta cuenta aún no puede cobrar. Conectar tu propia cuenta de pey llegará pronto.");
  }
  return session;
}
