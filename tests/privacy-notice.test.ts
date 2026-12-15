import { describe, expect, it } from "vitest";
import { customerSchema } from "@/lib/sales/schema";

// /privacidad lists the tax data we keep for an invoice. If this list changes,
// update the "Qué datos usamos" section and PRIVACY_UPDATED_AT in src/lib/privacy.ts.
describe("privacy notice stays in sync with the stored invoice data", () => {
  it("customer tax data has exactly the fields the notice lists", () => {
    expect(Object.keys(customerSchema.shape).sort()).toEqual(
      ["cfdiUse", "email", "legalName", "taxId", "taxSystem", "zip"].sort(),
    );
  });
});
