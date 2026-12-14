import { describe, expect, it } from "vitest";
import { addDays, defaultDay, digestDays, summarizeSales, startOfDay, type PanelSale } from "@/lib/sales/summary";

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

describe("summarizeSales: totals and invoice counts", () => {
  it("counts every sale and splits invoice states, counting 'not requested' only for paid sales", () => {
    const r = summarizeSales(
      [
        sale({ id: "a", status: "PAID", invoice: "ISSUED" }),
        sale({ id: "b", status: "PAID", invoice: "FAILED" }),
        sale({ id: "c", status: "PAID", invoice: "NOT_REQUESTED" }),
        sale({ id: "d", status: "PENDING", invoice: "NOT_REQUESTED" }),
        sale({ id: "e", status: "AMOUNT_MISMATCH" }),
      ],
      NOW,
    );
    expect(r.total).toBe(5);
    expect(r.invoices).toEqual({ issued: 1, failed: 1, notRequested: 1 });
  });
});

describe("addDays", () => {
  it("moves by local calendar days and lands on midnight", () => {
    const today = startOfDay(NOW);
    const yesterday = addDays(today, -1);
    expect(new Date(yesterday).getDate()).toBe(new Date(today - 12 * 3_600_000).getDate());
    expect(startOfDay(yesterday)).toBe(yesterday);
    expect(addDays(addDays(today, -30), 30)).toBe(today);
  });
});

describe("digestDays", () => {
  const today = startOfDay(NOW);
  const yesterday = addDays(today, -1);
  const lastWeek = addDays(today, -6);

  it("groups by local day, newest day first, sales newest first, with each day's summary", () => {
    const r = digestDays(
      [
        sale({ id: "y1", createdAt: yesterday + 10 * 3_600_000, status: "PAID", amount: 10, expiresAt: yesterday + 11 * 3_600_000 }),
        sale({ id: "t1", createdAt: today + 60_000, amount: 5 }),
        sale({ id: "y2", createdAt: yesterday + 12 * 3_600_000, amount: 7, expiresAt: yesterday + 13 * 3_600_000 }),
        sale({ id: "w1", createdAt: lastWeek + 3_600_000, status: "AMOUNT_MISMATCH" }),
      ],
      NOW,
    );
    expect(r.map((d) => d.day)).toEqual([today, yesterday, lastWeek]);
    expect(r[1].sales.map((s) => s.id)).toEqual(["y2", "y1"]);
    expect(r[1].summary.paid).toEqual({ amount: 10, count: 1 });
    // A pending sale from yesterday whose QR already expired counts as expired.
    expect(r[1].summary.expired).toEqual({ amount: 7, count: 1 });
    expect(r[2].summary.alerts.mismatch.map((s) => s.id)).toEqual(["w1"]);
  });

  it("returns nothing when there are no sales", () => {
    expect(digestDays([], NOW)).toEqual([]);
  });
});

describe("defaultDay", () => {
  const today = startOfDay(NOW);
  const yesterday = addDays(today, -1);
  const lastWeek = addDays(today, -6);

  it("opens on today when today has sales", () => {
    expect(defaultDay([today, yesterday], today)).toBe(today);
  });

  it("opens on the latest day with sales when today has none", () => {
    expect(defaultDay([lastWeek, yesterday], today)).toBe(yesterday);
  });

  it("opens on today when there is no history", () => {
    expect(defaultDay([], today)).toBe(today);
  });
});
