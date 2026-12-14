import { effectiveSaleStatus, type InvoiceStatus, type SaleStatus } from "./types";

/** What the panel needs from a sale document (Timestamps already converted to ms). */
export interface PanelSale {
  id: string;
  concept: string;
  numRef: string;
  amount: number;
  status: SaleStatus;
  invoice: InvoiceStatus;
  /** Set when the CFDI was issued but the email to the customer failed. */
  invoiceEmailError?: string;
  createdAt: number;
  expiresAt: number;
  extraPayments: number;
}

export interface DaySummary {
  /** Every sale of the day, whatever its state. */
  total: number;
  paid: { amount: number; count: number };
  pending: { amount: number; count: number };
  expired: { amount: number; count: number };
  /** Invoice counts: `notRequested` only counts paid sales (Modo B customers who never asked for one). */
  invoices: { issued: number; failed: number; notRequested: number };
  /** Sales that need the seller's attention. */
  alerts: { mismatch: PanelSale[]; extraPayments: PanelSale[]; invoiceFailed: PanelSale[] };
}

const cents = (n: number) => Math.round(n * 100);

/** Day totals per payment state. Expiry is derived from `expiresAt` at read time. */
export function summarizeSales(sales: PanelSale[], now: number): DaySummary {
  let paid = 0;
  let pending = 0;
  let expired = 0;
  const out: DaySummary = {
    total: sales.length,
    paid: { amount: 0, count: 0 },
    pending: { amount: 0, count: 0 },
    expired: { amount: 0, count: 0 },
    invoices: { issued: 0, failed: 0, notRequested: 0 },
    alerts: { mismatch: [], extraPayments: [], invoiceFailed: [] },
  };
  for (const s of sales) {
    const status = effectiveSaleStatus(s.status, s.expiresAt, now);
    if (status === "PAID") {
      paid += cents(s.amount);
      out.paid.count++;
    } else if (status === "PENDING") {
      pending += cents(s.amount);
      out.pending.count++;
    } else if (status === "EXPIRED") {
      expired += cents(s.amount);
      out.expired.count++;
    } else if (status === "AMOUNT_MISMATCH") {
      out.alerts.mismatch.push(s);
    }
    if (s.extraPayments > 0) out.alerts.extraPayments.push(s);
    if (s.invoice === "FAILED") {
      out.alerts.invoiceFailed.push(s);
      out.invoices.failed++;
    } else if (s.invoice === "ISSUED") {
      out.invoices.issued++;
    } else if (s.invoice === "NOT_REQUESTED" && status === "PAID") {
      out.invoices.notRequested++;
    }
  }
  out.paid.amount = paid / 100;
  out.pending.amount = pending / 100;
  out.expired.amount = expired / 100;
  return out;
}

/** Start of the local calendar day (the panel groups sales by day). */
export function startOfDay(now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Local midnight `n` calendar days after `dayStart` (negative goes back). */
export function addDays(dayStart: number, n: number): number {
  const d = new Date(dayStart);
  d.setDate(d.getDate() + n);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** How the panel groups sales: by calendar day, week (Monday to Sunday) or month. */
export type PeriodUnit = "day" | "week" | "month";

/** How many periods back the panel lists, per unit (the current one included). */
export const HISTORY_PERIODS: Record<PeriodUnit, number> = { day: 30, week: 5, month: 3 };

/** Local midnight of the Monday that starts the week of `t`. */
export function startOfWeek(t: number): number {
  const d = new Date(startOfDay(t));
  const sinceMonday = (d.getDay() + 6) % 7;
  return addDays(d.getTime(), -sinceMonday);
}

/** Local midnight of the first day of the month of `t`. */
export function startOfMonth(t: number): number {
  const d = new Date(t);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Start of the day, week or month that holds `t`. */
export function periodStart(t: number, unit: PeriodUnit): number {
  if (unit === "week") return startOfWeek(t);
  if (unit === "month") return startOfMonth(t);
  return startOfDay(t);
}

/** Start of the period `n` periods after the one starting at `start` (negative goes back). */
export function addPeriods(start: number, n: number, unit: PeriodUnit): number {
  if (unit === "week") return addDays(start, 7 * n);
  if (unit === "month") {
    const d = new Date(start);
    d.setDate(1);
    d.setMonth(d.getMonth() + n);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }
  return addDays(start, n);
}

/** Oldest period start the panel lists for `unit`. */
export function historyStart(now: number, unit: PeriodUnit): number {
  return addPeriods(periodStart(now, unit), -(HISTORY_PERIODS[unit] - 1), unit);
}

/** Oldest sale the panel loads: enough for every unit's history. */
export function panelHistoryStart(now: number): number {
  return Math.min(historyStart(now, "day"), historyStart(now, "week"), historyStart(now, "month"));
}

export interface PeriodDigest {
  /** Local midnight that starts the day, week or month. */
  start: number;
  /** That period's sales, newest first. */
  sales: PanelSale[];
  summary: DaySummary;
}

/**
 * Groups sales by the local day, week or month they were created, newest period first.
 * Periods without sales and sales older than the unit's history are left out.
 */
export function digestPeriods(sales: PanelSale[], now: number, unit: PeriodUnit): PeriodDigest[] {
  const oldest = historyStart(now, unit);
  const byPeriod = new Map<number, PanelSale[]>();
  for (const s of sales) {
    if (s.createdAt < oldest) continue;
    const start = periodStart(s.createdAt, unit);
    const list = byPeriod.get(start);
    if (list) list.push(s);
    else byPeriod.set(start, [s]);
  }
  return [...byPeriod.entries()]
    .sort(([a], [b]) => b - a)
    .map(([start, list]) => {
      const sorted = [...list].sort((a, b) => b.createdAt - a.createdAt);
      return { start, sales: sorted, summary: summarizeSales(sorted, now) };
    });
}

/**
 * Period the panel opens on: the current one when it has sales, otherwise the latest one that does,
 * so the panel is not empty on a quiet day. The current one when there is no history at all.
 */
export function defaultPeriod(periodsWithSales: number[], current: number): number {
  if (periodsWithSales.includes(current)) return current;
  const past = periodsWithSales.filter((d) => d < current);
  return past.length ? Math.max(...past) : current;
}
