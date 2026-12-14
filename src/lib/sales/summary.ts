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

/** How far back the panel lists days (sales older than this are not loaded). */
export const HISTORY_DAYS = 30;

/** Local midnight `n` calendar days after `dayStart` (negative goes back). */
export function addDays(dayStart: number, n: number): number {
  const d = new Date(dayStart);
  d.setDate(d.getDate() + n);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export interface DayDigest {
  /** Local midnight of the day. */
  day: number;
  /** That day's sales, newest first. */
  sales: PanelSale[];
  summary: DaySummary;
}

/** Groups sales by the local day they were created, newest day first; days without sales are left out. */
export function digestDays(sales: PanelSale[], now: number): DayDigest[] {
  const byDay = new Map<number, PanelSale[]>();
  for (const s of sales) {
    const day = startOfDay(s.createdAt);
    const list = byDay.get(day);
    if (list) list.push(s);
    else byDay.set(day, [s]);
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => b - a)
    .map(([day, list]) => {
      const sorted = [...list].sort((a, b) => b.createdAt - a.createdAt);
      return { day, sales: sorted, summary: summarizeSales(sorted, now) };
    });
}

/**
 * Day the panel opens on: today when it has sales, otherwise the latest day that does,
 * so the panel is not empty on a quiet day. Today when there is no history at all.
 */
export function defaultDay(daysWithSales: number[], today: number): number {
  if (daysWithSales.includes(today)) return today;
  const past = daysWithSales.filter((d) => d < today);
  return past.length ? Math.max(...past) : today;
}
