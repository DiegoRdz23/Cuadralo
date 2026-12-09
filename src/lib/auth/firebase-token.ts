import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

/**
 * Verifies a Firebase Auth ID token with `jose` directly.
 *
 * We avoid `firebase-admin/auth` here: its `jwks-rsa` dependency `require()`s the
 * ESM-only `jose` and crashes on Vercel (ERR_REQUIRE_ESM), which made every
 * authenticated route return 500. Same checks as the Admin SDK: RS256 signature
 * against Google's securetoken keys, issuer, audience, expiry and a non-empty `sub`.
 */
const JWKS_URL = new URL(
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
);

let defaultKeys: JWTVerifyGetKey | undefined;

export interface VerifiedFirebaseToken {
  uid: string;
  email?: string;
}

export async function verifyFirebaseIdToken(
  token: string,
  projectId: string,
  keys: JWTVerifyGetKey = (defaultKeys ??= createRemoteJWKSet(JWKS_URL)),
): Promise<VerifiedFirebaseToken> {
  const { payload } = await jwtVerify(token, keys, {
    algorithms: ["RS256"],
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
  });
  if (typeof payload.sub !== "string" || !payload.sub) throw new Error("token without subject");
  return { uid: payload.sub, email: typeof payload.email === "string" ? payload.email : undefined };
}
