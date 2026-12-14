import "server-only";
import { appEnv, firebaseAdminEnv } from "@/env";
import { verifyFirebaseIdToken } from "@/lib/auth/firebase-token";

export class AuthError extends Error {
  constructor(
    public readonly status: 401 | 403 | 404,
    message: string,
  ) {
    super(message);
  }
}

/** Verifies the Firebase ID token from `Authorization: Bearer …` and the seller allowlist. */
export async function requireSeller(req: Request): Promise<{ uid: string; email?: string }> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) throw new AuthError(401, "Inicia sesión para continuar.");

  let decoded;
  try {
    decoded = await verifyFirebaseIdToken(token, firebaseAdminEnv().FIREBASE_PROJECT_ID);
  } catch {
    throw new AuthError(401, "Tu sesión expiró. Vuelve a iniciar sesión.");
  }

  const allow = appEnv().SELLER_EMAILS;
  const email = decoded.email?.toLowerCase();
  if (allow.length && (!email || !allow.includes(email))) {
    throw new AuthError(403, "Esta cuenta no tiene permiso para cobrar.");
  }
  return { uid: decoded.uid, email };
}
