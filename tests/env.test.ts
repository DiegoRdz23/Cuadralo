import { describe, expect, it } from "vitest";
import { EnvError, envStatus, firebaseAdminEnv, serverEnv } from "@/env";

const full = {
  PEY_API_KEY: "k",
  PEY_WEBHOOK_SECRET: "whsec_x",
  FACTURAPI_KEY: "sk_test_x",
  FIREBASE_PROJECT_ID: "p",
  FIREBASE_CLIENT_EMAIL: "svc@p.iam.gserviceaccount.com",
  FIREBASE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\nabc\\n-----END PRIVATE KEY-----\\n",
  NEXT_PUBLIC_FIREBASE_API_KEY: "a",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "p.firebaseapp.com",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "p",
  NEXT_PUBLIC_FIREBASE_APP_ID: "1:2:web:3",
  DEMO_MODE: "true",
};

describe("env", () => {
  it("parses a complete server env with defaults", () => {
    const env = serverEnv(full);
    expect(env.PEY_API_BASE).toBe("https://api.pey.mx");
    expect(env.DEMO_MODE).toBe(true);
  });

  it("restores newlines in the Firebase private key", () => {
    expect(firebaseAdminEnv(full).FIREBASE_PRIVATE_KEY).toContain("\nabc\n");
  });

  it("accepts a quoted private key or one with real newlines", () => {
    const quoted = { ...full, FIREBASE_PRIVATE_KEY: `"${full.FIREBASE_PRIVATE_KEY}"` };
    const key = firebaseAdminEnv(quoted).FIREBASE_PRIVATE_KEY;
    expect(key.startsWith("-----BEGIN")).toBe(true);
    expect(key).toContain("\nabc\n");
    const real = { ...full, FIREBASE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n".replace(/\\n/g, "\n") };
    expect(firebaseAdminEnv(real).FIREBASE_PRIVATE_KEY).toContain("\nabc\n");
  });

  it("lists missing keys without leaking values", () => {
    const rest: Record<string, string> = { ...full };
    delete rest.PEY_API_KEY;
    try {
      serverEnv({ ...rest, FACTURAPI_KEY: "" });
      throw new Error("should have thrown");
    } catch (e) {
      expect(e).toBeInstanceOf(EnvError);
      expect((e as EnvError).missing.sort()).toEqual(["FACTURAPI_KEY", "PEY_API_KEY"]);
      expect((e as Error).message).not.toContain("whsec_x");
    }
  });

  it("parses the seller allowlist", () => {
    expect(serverEnv({ ...full, SELLER_EMAILS: " Demo@Cuadralo.mx, b@x.mx ," }).SELLER_EMAILS).toEqual([
      "demo@cuadralo.mx",
      "b@x.mx",
    ]);
    expect(serverEnv(full).SELLER_EMAILS).toEqual([]);
  });

  it("reports integration status as booleans only", () => {
    expect(envStatus({})).toEqual({ pey: false, peyWebhook: false, firebase: false, facturapi: false });
    expect(envStatus(full)).toEqual({ pey: true, peyWebhook: true, firebase: true, facturapi: true });
  });
});
