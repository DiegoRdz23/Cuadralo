import { describe, expect, it } from "vitest";
import { summarizeSales, startOfDay, type PanelSale } from "@/lib/sales/summary";

const NOW = Date.parse("2026-12-08T18:00:00Z");

function sale(p: Partial<PanelSale>): PanelSale {
  return {
    id: "s",
    concept: "x",
    numRef: "1",
    amount: 100,
    status: "PENDING",
    invoice: "NOT_REQUESTED",
    createdAt: NOW - 60_000,
    expiresAt: NOW + 600_000,
    extraPayments: 0,
    ...p,
  };
}

describe("summarizeSales", () => {
  it("splits paid, pending and expired (derived from expiresAt)", () => {
    const r = summarizeSales(
      [
        sale({ id: "a", status: "PAID", amount: 0.01 }),
        sale({ id: "b", status: "PAID", amount: 0.02 }),
        sale({ id: "c", amount: 50 }),
        sale({ id: "d", amount: 20, expiresAt: NOW - 1 }),
      ],
      NOW,
    );
    expect(r.paid).toEqual({ amount: 0.03, count: 2 });
    expect(r.pending).toEqual({ amount: 50, count: 1 });
    expect(r.expired).toEqual({ amount: 20, count: 1 });
  });

  it("raises alerts for mismatch, repeated payments and failed invoices without counting mismatch as money", () => {
    const r = summarizeSales(
      [
        sale({ id: "m", status: "AMOUNT_MISMATCH" }),
        sale({ id: "e", status: "PAID", extraPayments: 1 }),
        sale({ id: "f", status: "PAID", invoice: "FAILED" }),
      ],
      NOW,
    );
    expect(r.alerts.mismatch.map((s) => s.id)).toEqual(["m"]);
    expect(r.alerts.extraPayments.map((s) => s.id)).toEqual(["e"]);
    expect(r.alerts.invoiceFailed.map((s) => s.id)).toEqual(["f"]);
    expect(r.paid.count).toBe(2);
  });
});

describe("startOfDay", () => {
  it("returns local midnight", () => {
    const d = new Date(startOfDay(NOW));
    expect([d.getHours(), d.getMinutes(), d.getSeconds()]).toEqual([0, 0, 0]);
    expect(startOfDay(NOW)).toBeLessThanOrEqual(NOW);
  });
});
