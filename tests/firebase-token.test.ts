import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from "jose";
import { describe, expect, it } from "vitest";
import { verifyFirebaseIdToken } from "@/lib/auth/firebase-token";

const PROJECT = "cuadralo-test";

async function setup() {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwk = { ...(await exportJWK(publicKey)), kid: "k1", alg: "RS256", use: "sig" };
  return { privateKey, keys: createLocalJWKSet({ keys: [jwk] }) };
}

function sign(privateKey: CryptoKey, claims: { iss?: string; aud?: string; sub?: string; exp?: string }) {
  return new SignJWT({ email: "demo@cuadralo.mx" })
    .setProtectedHeader({ alg: "RS256", kid: "k1" })
    .setIssuer(claims.iss ?? `https://securetoken.google.com/${PROJECT}`)
    .setAudience(claims.aud ?? PROJECT)
    .setSubject(claims.sub ?? "uid-1")
    .setIssuedAt()
    .setExpirationTime(claims.exp ?? "1h")
    .sign(privateKey);
}

describe("verifyFirebaseIdToken", () => {
  it("accepts a valid token", async () => {
    const { privateKey, keys } = await setup();
    await expect(verifyFirebaseIdToken(await sign(privateKey, {}), PROJECT, keys)).resolves.toEqual({
      uid: "uid-1",
      email: "demo@cuadralo.mx",
    });
  });

  it("rejects wrong audience, issuer, expired and foreign-signed tokens", async () => {
    const { privateKey, keys } = await setup();
    const other = await generateKeyPair("RS256");
    await expect(verifyFirebaseIdToken(await sign(privateKey, { aud: "x" }), PROJECT, keys)).rejects.toThrow();
    await expect(verifyFirebaseIdToken(await sign(privateKey, { iss: "https://evil" }), PROJECT, keys)).rejects.toThrow();
    await expect(verifyFirebaseIdToken(await sign(privateKey, { exp: "-1h" }), PROJECT, keys)).rejects.toThrow();
    await expect(verifyFirebaseIdToken(await sign(other.privateKey, {}), PROJECT, keys)).rejects.toThrow();
  });
});
