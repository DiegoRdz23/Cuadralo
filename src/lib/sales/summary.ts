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
  paid: { amount: number; count: number };
  pending: { amount: number; count: number };
  expired: { amount: number; count: number };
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
    paid: { amount: 0, count: 0 },
    pending: { amount: 0, count: 0 },
    expired: { amount: 0, count: 0 },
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
    if (s.invoice === "FAILED") out.alerts.invoiceFailed.push(s);
  }
  out.paid.amount = paid / 100;
  out.pending.amount = pending / 100;
  out.expired.amount = expired / 100;
  return out;
}

/** Start of the local calendar day (the panel shows "Ventas de hoy"). */
export function startOfDay(now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
