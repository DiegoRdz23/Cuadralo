/**
 * Security headers sent on every route (next.config.ts → headers()).
 *
 * The CSP is deliberately narrow: it blocks framing (clickjacking on /panel), plugins,
 * <base> hijacking and native form posts to other origins, without touching script-src or
 * connect-src, so Next.js inline scripts, Firebase Auth and Firestore keep working.
 * A full script/connect CSP needs per-request nonces and is left for after the hackathon.
 */
export const CONTENT_SECURITY_POLICY = [
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export const SECURITY_HEADERS: ReadonlyArray<{ key: string; value: string }> = [
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  // Older browsers that ignore frame-ancestors.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // /factura/[token] carries a bearer token in the path: never send the full URL to other sites.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
];
