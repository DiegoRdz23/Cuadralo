import { describe, expect, it } from "vitest";
import {
  addDays,
  addPeriods,
  defaultPeriod,
  digestPeriods,
  historyStart,
  panelHistoryStart,
  periodStart,
  startOfDay,
  startOfMonth,
  startOfWeek,
  summarizeSales,
  type PanelSale,
} from "@/lib/sales/summary";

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

describe("periodStart and addPeriods", () => {
  it("starts weeks on Monday at local midnight", () => {
    const w = startOfWeek(NOW);
    const d = new Date(w);
    expect(d.getDay()).toBe(1);
    expect([d.getHours(), d.getMinutes()]).toEqual([0, 0]);
    expect(w).toBeLessThanOrEqual(NOW);
    expect(NOW - w).toBeLessThan(7 * 86_400_000);
    // A Sunday belongs to the week that started six days before.
    const sunday = addDays(w, 6) + 12 * 3_600_000;
    expect(startOfWeek(sunday)).toBe(w);
    expect(startOfWeek(addDays(w, 7))).toBe(addDays(w, 7));
  });

  it("starts months on the 1st at local midnight and steps across years", () => {
    const m = startOfMonth(NOW);
    expect(new Date(m).getDate()).toBe(1);
    expect(periodStart(NOW, "month")).toBe(m);
    const jan = addPeriods(m, 1, "month");
    expect([new Date(jan).getMonth(), new Date(jan).getDate()]).toEqual([(new Date(m).getMonth() + 1) % 12, 1]);
    expect(addPeriods(addPeriods(m, -2, "month"), 2, "month")).toBe(m);
  });

  it("loads enough history for every unit", () => {
    const since = panelHistoryStart(NOW);
    expect(since).toBeLessThanOrEqual(historyStart(NOW, "day"));
    expect(since).toBeLessThanOrEqual(historyStart(NOW, "week"));
    expect(since).toBeLessThanOrEqual(historyStart(NOW, "month"));
    expect(historyStart(NOW, "week")).toBe(addDays(startOfWeek(NOW), -28));
  });
});

describe("digestPeriods", () => {
  const today = startOfDay(NOW);
  const yesterday = addDays(today, -1);
  const lastWeek = addDays(today, -6);

  it("groups by local day, newest day first, sales newest first, with each day's summary", () => {
    const r = digestPeriods(
      [
        sale({ id: "y1", createdAt: yesterday + 10 * 3_600_000, status: "PAID", amount: 10, expiresAt: yesterday + 11 * 3_600_000 }),
        sale({ id: "t1", createdAt: today + 60_000, amount: 5 }),
        sale({ id: "y2", createdAt: yesterday + 12 * 3_600_000, amount: 7, expiresAt: yesterday + 13 * 3_600_000 }),
        sale({ id: "w1", createdAt: lastWeek + 3_600_000, status: "AMOUNT_MISMATCH" }),
      ],
      NOW,
      "day",
    );
    expect(r.map((d) => d.start)).toEqual([today, yesterday, lastWeek]);
    expect(r[1].sales.map((s) => s.id)).toEqual(["y2", "y1"]);
    expect(r[1].summary.paid).toEqual({ amount: 10, count: 1 });
    // A pending sale from yesterday whose QR already expired counts as expired.
    expect(r[1].summary.expired).toEqual({ amount: 7, count: 1 });
    expect(r[2].summary.alerts.mismatch.map((s) => s.id)).toEqual(["w1"]);
  });

  it("adds up a whole week and a whole month", () => {
    const week = startOfWeek(NOW);
    const month = startOfMonth(NOW);
    const prevWeek = addPeriods(week, -1, "week");
    const prevMonth = addPeriods(month, -1, "month");
    const sales = [
      sale({ id: "a", createdAt: week + 3_600_000, status: "PAID", amount: 100, invoice: "ISSUED" }),
      sale({ id: "b", createdAt: week + 2 * 3_600_000, status: "PAID", amount: 50.5 }),
      sale({ id: "c", createdAt: prevWeek + 3_600_000, status: "PAID", amount: 20, invoice: "FAILED" }),
      sale({ id: "d", createdAt: prevMonth + 3_600_000, status: "PAID", amount: 7 }),
    ];
    const weeks = digestPeriods(sales, NOW, "week");
    expect(weeks[0].start).toBe(week);
    expect(weeks[0].summary.paid).toEqual({ amount: 150.5, count: 2 });
    expect(weeks[0].summary.invoices.issued).toBe(1);
    expect(weeks.find((w) => w.start === prevWeek)?.summary.invoices.failed).toBe(1);

    const months = digestPeriods(sales, NOW, "month");
    expect(months.map((m) => m.start)).toEqual([month, prevMonth]);
    const thisMonth = months[0].summary;
    // Sales from this month only: a, b, and c when last week was still this month.
    const expected = [100, 50.5, prevWeek + 3_600_000 >= month ? 20 : 0].reduce((x, y) => x + y, 0);
    expect(thisMonth.paid.amount).toBe(expected);
  });

  it("leaves out sales older than the unit's history", () => {
    const old = addDays(startOfDay(NOW), -40);
    const r = digestPeriods([sale({ id: "o", createdAt: old })], NOW, "day");
    expect(r).toEqual([]);
    expect(digestPeriods([sale({ id: "o", createdAt: old })], NOW, "month").length).toBe(1);
  });

  it("returns nothing when there are no sales", () => {
    expect(digestPeriods([], NOW, "week")).toEqual([]);
  });
});

describe("defaultPeriod", () => {
  const today = startOfDay(NOW);
  const yesterday = addDays(today, -1);
  const lastWeek = addDays(today, -6);

  it("opens on the current period when it has sales", () => {
    expect(defaultPeriod([today, yesterday], today)).toBe(today);
  });

  it("opens on the latest period with sales when the current one has none", () => {
    expect(defaultPeriod([lastWeek, yesterday], today)).toBe(yesterday);
  });

  it("opens on the current period when there is no history", () => {
    expect(defaultPeriod([], today)).toBe(today);
  });
});
