import type { CustomerData } from "@/lib/sales/schema";
import type { InvoiceStatus, SaleMode, SaleStatus } from "@/lib/sales/types";

/**
 * H7 · Modo B: after a RESTAURANT sale is paid, the customer gets a one-use link
 * (/factura/[token]) to enter their tax data and receive the CFDI.
 * Data: invoiceRequests/{token} { saleId, createdAt, expiresAt, usedAt? } (server only)
 * and publicSales/{saleId}.invoiceLinkToken (what /cobro shows).
 */

/** The link accepts tax data for 24 h after the payment. */
export const INVOICE_REQUEST_TTL_MS = 24 * 60 * 60 * 1000;
/** Once issued, the customer can download PDF/XML with the same link for 30 days. */
export const INVOICE_DOWNLOAD_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

/** 18 random bytes → 24 base64url chars. */
export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{24}$/;

export function isTokenFormat(token: string): boolean {
  return TOKEN_PATTERN.test(token);
}

export interface InvoiceRequestRecord {
  saleId: string;
  createdAt: Date;
  expiresAt: Date;
  usedAt?: Date;
}

/** The slice of sales/{id} this flow reads. No tax data leaves the server. */
export interface RequestSale {
  mode: SaleMode;
  status: SaleStatus;
  concept: string;
  amount: number;
  invoiceStatus: InvoiceStatus;
  invoiceError?: string;
}

export type BlockReason = "NOT_FOUND" | "EXPIRED" | "USED" | "NOT_PAID";

/**
 * Pure: can this request take tax data now? A used link reopens only if its invoice FAILED
 * (so the customer can fix a typo the SAT rejected); it never issues a second CFDI.
 */
export function redeemBlock(req: InvoiceRequestRecord | null, sale: RequestSale | null, now: Date): BlockReason | null {
  if (!req || !sale || sale.mode !== "RESTAURANT") return "NOT_FOUND";
  if (sale.status !== "PAID") return "NOT_PAID";
  if (req.usedAt && sale.invoiceStatus !== "FAILED") return "USED";
  if (now.getTime() >= req.expiresAt.getTime()) return "EXPIRED";
  return null;
}

export type RequestState =
  | { kind: "NOT_FOUND" }
  | { kind: "EXPIRED"; sale: RequestSale }
  | { kind: "OPEN"; sale: RequestSale; retry: boolean }
  | { kind: "DONE"; sale: RequestSale; canDownload: boolean };

/** Pure: what /factura/[token] shows. */
export function requestState(req: InvoiceRequestRecord | null, sale: RequestSale | null, now: Date): RequestState {
  if (!req || !sale || sale.mode !== "RESTAURANT") return { kind: "NOT_FOUND" };
  const block = redeemBlock(req, sale, now);
  if (block === "USED") {
    const canDownload =
      sale.invoiceStatus === "ISSUED" && now.getTime() < req.createdAt.getTime() + INVOICE_DOWNLOAD_WINDOW_MS;
    return { kind: "DONE", sale, canDownload };
  }
  if (block === "EXPIRED") return { kind: "EXPIRED", sale };
  if (block === "NOT_PAID") return { kind: "NOT_FOUND" };
  return { kind: "OPEN", sale, retry: !!req.usedAt };
}

export interface InvoiceRequestStore {
  /**
   * Atomically: if publicSales/{saleId} already has invoiceLinkToken, return it; else create
   * invoiceRequests/{token} and set invoiceLinkToken. Never two tokens for one sale.
   */
  create(saleId: string, token: string, now: Date, expiresAt: Date): Promise<string>;
  read(token: string): Promise<{ req: InvoiceRequestRecord | null; sale: RequestSale | null }>;
  /**
   * Atomically: read the request and its sale, apply `redeemBlock`, and if allowed save
   * sales/{id}.customer, set invoice.status = PENDING (keeping attempts), clear invoice.error,
   * set usedAt and mirror invoiceStatus to publicSales.
   */
  redeem(token: string, customer: CustomerData, now: Date): Promise<{ ok: true; saleId: string } | { ok: false; reason: BlockReason }>;
}

export interface CreateDeps {
  store: InvoiceRequestStore;
  newToken: () => string;
  now?: () => Date;
}

/** Called once the pey payment marks a RESTAURANT sale PAID (webhook hook `onPaidRestaurant`). */
export async function createInvoiceRequest(saleId: string, { store, newToken, now = () => new Date() }: CreateDeps) {
  const t = now();
  return store.create(saleId, newToken(), t, new Date(t.getTime() + INVOICE_REQUEST_TTL_MS));
}

export type SubmitResult =
  | { ok: true; outcome: "ISSUED" | "PENDING" | "FAILED" | "IN_PROGRESS"; error?: string }
  | { ok: false; reason: BlockReason };

export interface SubmitDeps {
  store: InvoiceRequestStore;
  /** issueInvoiceForSale from lib/invoices: never throws, never touches the payment. */
  issue: (saleId: string) => Promise<{ outcome: string; error?: string }>;
  now?: () => Date;
}

/** POST /api/invoice-requests/[token]: save the customer's tax data once, then stamp. */
export async function submitInvoiceRequest(
  token: string,
  customer: CustomerData,
  { store, issue, now = () => new Date() }: SubmitDeps,
): Promise<SubmitResult> {
  if (!isTokenFormat(token)) return { ok: false, reason: "NOT_FOUND" };
  const redeemed = await store.redeem(token, customer, now());
  if (!redeemed.ok) return redeemed;
  const res = await issue(redeemed.saleId);
  switch (res.outcome) {
    case "ISSUED":
    case "ALREADY_ISSUED":
      return { ok: true, outcome: "ISSUED" };
    case "PENDING":
      return { ok: true, outcome: "PENDING" };
    case "IN_PROGRESS":
      return { ok: true, outcome: "IN_PROGRESS" };
    default:
      return { ok: true, outcome: "FAILED", error: res.error ?? "No pudimos timbrar tu factura." };
  }
}
