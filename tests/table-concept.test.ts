import { describe, expect, it } from "vitest";
import { tableConcept } from "@/app/panel/mesa/concept";
import { createSaleSchema } from "@/lib/sales/schema";

describe("tableConcept", () => {
  it("turns a bare number into MESA n", () => {
    expect(tableConcept("4")).toBe("MESA 4");
    expect(tableConcept(" 12 ")).toBe("MESA 12");
  });
  it("keeps other text in capitals and defaults when empty", () => {
    expect(tableConcept("terraza 2")).toBe("TERRAZA 2");
    expect(tableConcept("   ")).toBe("CONSUMO EN MESA");
  });
  it("never exceeds pey's 40-char concept and passes the sale schema as RESTAURANT", () => {
    const concept = tableConcept("x".repeat(60));
    expect(concept).toHaveLength(40);
    const parsed = createSaleSchema.parse({ concept: tableConcept("4"), amount: 385.5, mode: "RESTAURANT" });
    expect(parsed).toMatchObject({ concept: "MESA 4", mode: "RESTAURANT" });
    expect(parsed.customer).toBeUndefined();
  });
});
