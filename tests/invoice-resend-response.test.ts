import { describe, expect, it } from "vitest";
import { resendResponse } from "@/lib/invoices/resend-response";

describe("resendResponse", () => {
  it("returns only the masked email on success", async () => {
    const res = resendResponse({ ok: true, maskedEmail: "c•••@example.com" }, "customer");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ maskedEmail: "c•••@example.com" });
  });

  it("answers 429 with Retry-After while the cooldown runs", async () => {
    const res = resendResponse({ ok: false, reason: "TOO_SOON", retryAfterMs: 4 * 60_000 + 12_300 }, "seller");
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("253");
    const json = await res.json();
    expect(json.error.code).toBe("TOO_SOON");
    expect(json.error.message).toContain("5 minutos");
  });

  it("never shows the provider's error to the customer", async () => {
    const error = "La llave de Facturapi no es válida. Revisa FACTURAPI_KEY en Vercel.";
    const customer = await resendResponse({ ok: false, reason: "SEND_FAILED", error }, "customer").json();
    const seller = await resendResponse({ ok: false, reason: "SEND_FAILED", error }, "seller").json();
    expect(customer.error.message).not.toContain("FACTURAPI_KEY");
    expect(seller.error.message).toContain("FACTURAPI_KEY");
  });

  it("maps the other blocks to 404 and 409", () => {
    expect(resendResponse({ ok: false, reason: "NOT_FOUND" }, "customer").status).toBe(404);
    expect(resendResponse({ ok: false, reason: "NOT_ISSUED" }, "seller").status).toBe(409);
    expect(resendResponse({ ok: false, reason: "NO_EMAIL" }, "seller").status).toBe(409);
  });
});
