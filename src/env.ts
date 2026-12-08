import { z } from "zod";

/**
 * Environment validation.
 *
 * Validation is lazy: importing this module never throws, so `next build`
 * works without secrets. Call `serverEnv()` / `clientEnv()` at request time
 * and you get a typed object or a clear error listing the missing keys.
 * Never log or return the values themselves.
 */

const nonEmpty = z.string().trim().min(1);

export const peySchema = z.object({
  PEY_API_KEY: nonEmpty,
  PEY_API_BASE: z.url().default("https://api.pey.mx"),
});

export const peyWebhookSchema = z.object({
  PEY_WEBHOOK_SECRET: nonEmpty,
});

export const facturapiSchema = z.object({
  FACTURAPI_KEY: nonEmpty,
  // Optional SAT product key for invoice items (see lib/invoices/facturapi.ts).
  FACTURAPI_PRODUCT_KEY: z
    .string()
    .trim()
    .regex(/^\d{8}$/)
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export const firebaseAdminSchema = z.object({
  FIREBASE_PROJECT_ID: nonEmpty,
  FIREBASE_CLIENT_EMAIL: z.email(),
  // Accept the PEM with real newlines or literal "\n", with or without
  // surrounding quotes (common copy/paste mistakes).
  FIREBASE_PRIVATE_KEY: nonEmpty.transform((v) =>
    v.replace(/^(["'])([\s\S]*)\1$/, "$2").replace(/\\n/g, "\n"),
  ),
});

export const appSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url().optional(),
  DEMO_MODE: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  // Comma-separated seller emails allowed to create charges. Empty = any signed-in user.
  SELLER_EMAILS: z
    .string()
    .optional()
    .transform((v) =>
      (v ?? "")
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean),
    ),
});

export const serverSchema = peySchema
  .extend(peyWebhookSchema.shape)
  .extend(facturapiSchema.shape)
  .extend(firebaseAdminSchema.shape)
  .extend(appSchema.shape);

export const clientSchema = z.object({
  NEXT_PUBLIC_FIREBASE_API_KEY: nonEmpty,
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: nonEmpty,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: nonEmpty,
  NEXT_PUBLIC_FIREBASE_APP_ID: nonEmpty,
});

/** Optional demo credentials shown on /login when DEMO_MODE is on (demo account only). */
export function demoCredentials(): { email: string; password: string } | null {
  const email = process.env.NEXT_PUBLIC_DEMO_EMAIL;
  const password = process.env.NEXT_PUBLIC_DEMO_PASSWORD;
  return email && password ? { email, password } : null;
}

export type ServerEnv = z.infer<typeof serverSchema>;
export type ClientEnv = z.infer<typeof clientSchema>;

type Source = Record<string, string | undefined>;

export class EnvError extends Error {
  constructor(public readonly missing: string[]) {
    super(`Invalid or missing environment variables: ${missing.join(", ")}`);
    this.name = "EnvError";
  }
}

function parseOrThrow<S extends z.ZodType>(schema: S, source: Source): z.infer<S> {
  const result = schema.safeParse(source);
  if (!result.success) {
    const keys = [...new Set(result.error.issues.map((i) => String(i.path[0])))];
    throw new EnvError(keys);
  }
  return result.data;
}

/** Full server env. Throws EnvError if anything is missing. Server only. */
export function serverEnv(source: Source = process.env): ServerEnv {
  return parseOrThrow(serverSchema, source);
}

/** Firebase admin credentials only. Server only. */
export function firebaseAdminEnv(source: Source = process.env) {
  return parseOrThrow(firebaseAdminSchema, source);
}

export function peyEnv(source: Source = process.env) {
  return parseOrThrow(peySchema, source);
}

export function peyWebhookEnv(source: Source = process.env) {
  return parseOrThrow(peyWebhookSchema, source);
}

export function appEnv(source: Source = process.env) {
  return parseOrThrow(appSchema, source);
}

export function facturapiEnv(source: Source = process.env) {
  return parseOrThrow(facturapiSchema, source);
}

/**
 * Public Firebase config. NEXT_PUBLIC_* must be referenced literally so
 * Next.js inlines them into the browser bundle.
 */
export function clientEnv(): ClientEnv {
  return parseOrThrow(clientSchema, {
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  });
}

/** Booleans only: which integrations are fully configured. Safe to expose. */
export function envStatus(source: Source = process.env) {
  const ok = (schema: z.ZodType) => schema.safeParse(source).success;
  return {
    pey: ok(peySchema),
    peyWebhook: ok(peyWebhookSchema),
    firebase: ok(firebaseAdminSchema) && ok(clientSchema),
    facturapi: ok(facturapiSchema),
  };
}
