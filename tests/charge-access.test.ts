import { describe, expect, it } from "vitest";
import { canChargeWith } from "@/lib/auth/charge-access";

describe("canChargeWith", () => {
  it("lets any signed-in account charge when the allowlist is empty", () => {
    expect(canChargeWith("nueva@example.com", [])).toBe(true);
    expect(canChargeWith(undefined, [])).toBe(true);
  });

  it("lets only listed emails charge, ignoring case", () => {
    const allow = ["equipo@cuadralo.mx", "demo@cuadralo.mx"];
    expect(canChargeWith("Equipo@Cuadralo.mx", allow)).toBe(true);
    expect(canChargeWith("nueva@example.com", allow)).toBe(false);
    expect(canChargeWith(undefined, allow)).toBe(false);
  });
});
