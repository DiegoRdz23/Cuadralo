import { describe, expect, it } from "vitest";
import { isSaleOwner } from "@/lib/auth/sale-owner";

describe("isSaleOwner", () => {
  it("accepts only the account that created the sale", () => {
    expect(isSaleOwner({ createdBy: "seller" }, "seller")).toBe(true);
    expect(isSaleOwner({ createdBy: "seller" }, "other")).toBe(false);
  });

  it("rejects missing sales and sales without an owner", () => {
    expect(isSaleOwner(undefined, "seller")).toBe(false);
    expect(isSaleOwner({}, "seller")).toBe(false);
    expect(isSaleOwner({ createdBy: 7 }, "7")).toBe(false);
  });
});
