import type { CustomerData } from "@/lib/sales/schema";
import type { InvoiceStatus, SaleMode, SaleStatus } from "@/lib/sales/types";
import type { InvoiceFileFormat, InvoiceProvider, ProviderInvoice } from "./provider";
import { InvoiceProviderError, invoiceErrorMessage } from "./provider";

/** sales/{id}.invoice. No download URLs: they are short-lived credentials. */
export interface SaleInvoice {
  status: InvoiceStatus;
  providerId?: string;
  uuid?: string;
  verificationUrl?: string;
  error?: string;
  attempts?: number;
  lockedUntil?: Date;
  issuedAt?: Date;
  emailedAt?: Date;
  emailError?: string;
  updatedAt?: Date;
}

/** The slice of a sale that invoicing reads. */
export interface InvoiceableSale {
  id: string;
  mode: SaleMode;
  status: SaleStatus;
  concept: string;
  amount: number;
  /** Charged amount reported by pey, if the webhook stored it. */
  paidAmount?: number;
  customer?: CustomerData;
  invoice: SaleInvoice;
}

export type SkipOutcome = "NOT_FOUND" | "NOT_PAID" | "NO_CUSTOMER" | "ALREADY_ISSUED" | "IN_PROGRESS";
export type InvoiceOutcome = "ISSUED" | "PENDING" | "FAILED" | SkipOutcome;

export interface IssueInvoiceResult {
  outcome: InvoiceOutcome;
  /** Spanish message when outcome is FAILED. */
  error?: string;
}

/** How long one attempt holds the sale (webhook and "Reintentar" can race). */
export const INVOICE_LEASE_MS = 60_000;

/** Pure: can this sale be invoiced right now? */
export function invoiceSkipReason(sale: InvoiceableSale | null, now: Date): SkipOutcome | null {
  if (!sale) return "NOT_FOUND";
  if (sale.status !== "PAID") return "NOT_PAID"; // AMOUNT_MISMATCH never gets invoiced
  if (!sale.customer) return "NO_CUSTOMER"; // Modo B: waits for /factura/[token]
  if (sale.invoice?.status === "ISSUED") return "ALREADY_ISSUED";
  if (sale.invoice?.lockedUntil && sale.invoice.lockedUntil.getTime() > now.getTime()) return "IN_PROGRESS";
  return null;
}

export type ClaimResult = { claimed: true; sale: InvoiceableSale } | { claimed: false; outcome: SkipOutcome };

export interface InvoiceStore {
  getSale(saleId: string): Promise<InvoiceableSale | null>;
  /**
   * Atomically: read the sale, apply `invoiceSkipReason`, and if eligible set
   * `invoice.lockedUntil = now + leaseMs`.
   */
  claim(saleId: string, now: Date, leaseMs: number): Promise<ClaimResult>;
  /** Replaces sales/{id}.invoice (releasing the lock) and mirrors the status to publicSales. */
  saveInvoice(saleId: string, invoice: SaleInvoice): Promise<void>;
}

export interface InvoiceDeps {
  store: InvoiceStore;
  /** Lazy so a missing FACTURAPI_KEY becomes a FAILED invoice, not a crash. */
  provider: () => InvoiceProvider;
  now?: () => Date;
  log?: (msg: string, data: Record<string, unknown>) => void;
}

const defaultLog = (msg: string, data: Record<string, unknown>) => console.error(msg, data);

function errorMessage(e: unknown): string {
  if (e instanceof InvoiceProviderError) return e.userMessage;
  if (e instanceof Error && e.name === "EnvError") {
    return "La facturación aún no está configurada (falta FACTURAPI_KEY).";
  }
  return invoiceErrorMessage({ status: 0, message: "" });
}

/**
 * Issues the CFDI for a paid sale. Idempotent and safe to call from the pey
 * webhook (H4) and from "Reintentar factura". Never throws and never touches
 * the payment status: a failed invoice leaves the sale PAID.
 */
export async function issueInvoiceForSale(saleId: string, deps: InvoiceDeps): Promise<IssueInvoiceResult> {
  const now = deps.now ?? (() => new Date());
  const log = deps.log ?? defaultLog;

  let claim: ClaimResult;
  try {
    claim = await deps.store.claim(saleId, now(), INVOICE_LEASE_MS);
  } catch (e) {
    log("invoice claim failed", { saleId, name: e instanceof Error ? e.name : "unknown" });
    return { outcome: "FAILED", error: "No pudimos leer la venta. Reintenta la factura." };
  }
  if (!claim.claimed) return { outcome: claim.outcome };

  const sale = claim.sale;
  const prev = sale.invoice ?? { status: "PENDING" };
  const attempts = (prev.attempts ?? 0) + 1;
  const base: SaleInvoice = { status: prev.status, attempts };
  if (prev.providerId) base.providerId = prev.providerId;

  try {
    const provider = deps.provider();
    let inv: ProviderInvoice | null = null;

    // 1) A previous attempt got an id (e.g. 202 pending): ask for its status, never re-create it.
    if (prev.providerId) {
      inv = await provider.retrieve(prev.providerId);
      if (inv.status === "failed" || inv.status === "canceled" || inv.status === "draft") inv = null;
    }
    // 2) A previous attempt may have created it and then died before saving: recover by external_id.
    if (!inv && attempts > 1) inv = await provider.findByExternalId(sale.id);
    // 3) Create it.
    if (!inv) {
      try {
        inv = await provider.issue({
          externalId: sale.id,
          idempotencyKey: `cuadralo-${sale.id}-${attempts}`,
          customer: sale.customer!,
          concept: sale.concept,
          amount: sale.paidAmount ?? sale.amount,
        });
      } catch (e) {
        if (e instanceof InvoiceProviderError && e.code === "idempotency_key_in_use") {
          inv = await provider.findByExternalId(sale.id);
        }
        if (!inv) throw e;
      }
    }

    if (inv.status === "valid") {
      const issued: SaleInvoice = {
        ...base,
        status: "ISSUED",
        providerId: inv.id,
        issuedAt: now(),
        updatedAt: now(),
        ...(inv.uuid ? { uuid: inv.uuid } : {}),
        ...(inv.verificationUrl ? { verificationUrl: inv.verificationUrl } : {}),
      };
      try {
        await provider.sendByEmail(inv.id, sale.customer!.email);
        issued.emailedAt = now();
      } catch (e) {
        log("invoice email failed", { saleId, status: e instanceof InvoiceProviderError ? e.status : 0 });
        issued.emailError = "La factura se timbró, pero no se pudo enviar por correo. Descárgala desde el panel.";
      }
      await deps.store.saveInvoice(saleId, issued);
      return { outcome: "ISSUED" };
    }

    if (inv.status === "pending") {
      await deps.store.saveInvoice(saleId, { ...base, status: "PENDING", providerId: inv.id, updatedAt: now() });
      return { outcome: "PENDING" };
    }

    throw new InvoiceProviderError(0, `Unexpected invoice status ${inv.status}`);
  } catch (e) {
    const error = errorMessage(e);
    const pe = e instanceof InvoiceProviderError ? e : null;
    // No customer or tax data in logs.
    log("invoice issue failed", {
      saleId,
      attempts,
      status: pe?.status,
      code: pe?.code,
      logId: pe?.logId,
      name: e instanceof Error ? e.name : "unknown",
    });
    try {
      await deps.store.saveInvoice(saleId, { ...base, status: "FAILED", error, updatedAt: now() });
    } catch (saveErr) {
      log("invoice save failed", { saleId, name: saveErr instanceof Error ? saveErr.name : "unknown" });
    }
    return { outcome: "FAILED", error };
  }
}

export type DownloadResult =
  | { ok: true; url: string; expiresAt: string | null }
  | { ok: false; reason: "NOT_FOUND" | "NOT_ISSUED" };

/** Fresh signed URL for the seller's panel. Throws InvoiceProviderError on provider failure. */
export async function getInvoiceDownloadUrl(
  saleId: string,
  format: InvoiceFileFormat,
  deps: Pick<InvoiceDeps, "store" | "provider">,
): Promise<DownloadResult> {
  const sale = await deps.store.getSale(saleId);
  if (!sale) return { ok: false, reason: "NOT_FOUND" };
  if (sale.invoice?.status !== "ISSUED" || !sale.invoice.providerId) return { ok: false, reason: "NOT_ISSUED" };
  const { url, expiresAt } = await deps.provider().downloadUrl(sale.invoice.providerId, format);
  return { ok: true, url, expiresAt };
}
