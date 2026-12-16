import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";
import { CONTENT_SECURITY_POLICY, SECURITY_HEADERS } from "@/lib/http/security-headers";

const byKey = (key: string) => SECURITY_HEADERS.find((h) => h.key === key)?.value;

describe("security headers", () => {
  it("blocks framing, plugins and base hijacking", () => {
    expect(CONTENT_SECURITY_POLICY).toContain("frame-ancestors 'none'");
    expect(CONTENT_SECURITY_POLICY).toContain("object-src 'none'");
    expect(CONTENT_SECURITY_POLICY).toContain("base-uri 'self'");
    expect(byKey("X-Frame-Options")).toBe("DENY");
  });

  it("does not restrict scripts or connections (Next.js inline scripts, Firebase)", () => {
    expect(CONTENT_SECURITY_POLICY).not.toMatch(/script-src|connect-src|default-src/);
  });

  it("never leaks full URLs (factura tokens) in the referrer", () => {
    expect(byKey("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
  });

  it("applies to every route", async () => {
    const rules = await nextConfig.headers!();
    expect(rules).toEqual([{ source: "/:path*", headers: [...SECURITY_HEADERS] }]);
  });
});
