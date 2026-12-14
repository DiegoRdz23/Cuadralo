import type { CodiQrTransaction } from "@/lib/pey/types";
import { shouldInvoice, type Payment, type PaymentStore } from "./payments";
import { effectiveSaleStatus, type SaleStatus } from "./types";

/** Minimum time between two checks of the same sale, shared by every tab and device. */
export const VERIFY_COOLDOWN_MS = 15_000;

export type VerifyResult =
  /** Sale already PAID / AMOUNT_MISMATCH: pey was not called. */
  | "ALREADY_SETTLED"
  /** pey has no paid transaction for this QR yet. */
  | "NOT_PAID_YET"
  /** Found a payment the webhook had not delivered: sale marked now. */
  | "PAID"
  | "AMOUNT_MISMATCH"
  /** Found the payment, but the webhook had already recorded it (race): nothing changed. */
  | "ALREADY_APPLIED"
  | "DUPLICATE_PAYMENT"
  /** Sale has no CoDi QR id to look up. */
  | "NO_QR"
  /** QR expired: nothing to check, pey was not called. */
  | "EXPIRED";

export type VerifyOutcome =
  | { kind: "NOT_FOUND" }
  | { kind: "TOO_SOON"; retryAfterSec: number }
  | { kind: "DONE"; result: VerifyResult; status: SaleStatus; checkedPey: boolean };

export interface SaleToVerify {
  status: SaleStatus;
  codiQrId: string | null;
  expiresAt: Date;
}

export type VerifyClaim =
  | { kind: "NOT_FOUND" }
  | { kind: "TOO_SOON"; retryAfterMs: number }
  | { kind: "OK"; sale: SaleToVerify };

export interface VerifyDeps {
  /**
   * Reads the sale and, only if it is still PENDING, stamps `lastVerifiedAt` atomically.
   * Returns TOO_SOON when the previous check was under `cooldownMs` ago.
   */
  claimVerify(saleId: string, now: Date, cooldownMs: number): Promise<VerifyClaim>;
  applyPayment: PaymentStore["applyPayment"];
  /** One call to GET /transaction/codi/qr/{id}. */
  listQrTransactions(codiQrId: string): Promise<CodiQrTransaction[]>;
  onPaidWithInvoice?: (saleId: string) => Promise<void>;
  /** Mode B (H7): create the one-use /factura/[token] link, same as the webhook. Failures never revert the payment. */
  onPaidRestaurant?: (saleId: string) => Promise<unknown>;
  now?: () => Date;
  log?: (msg: string, data: Record<string, unknown>) => void;
}

/** First paid transaction, oldest first: later ones arrive by webhook as extra payments. */
export function firstPaid(items: CodiQrTransaction[]): CodiQrTransaction | null {
  const paid = items.filter((t) => t.status === "PAID");
  paid.sort((a, b) => (a.datePaid ?? Infinity) - (b.datePaid ?? Infinity));
  return paid[0] ?? null;
}

export function toVerifiedPayment(t: CodiQrTransaction, codiQrId: string, now: Date): Payment {
  return {
    transactionId: t.id,
    amount: t.amount,
    paidAt: t.datePaid ? new Date(t.datePaid * 1000) : now,
    codiQrId,
    numRef: null,
    source: "VERIFY",
  };
}

/**
 * "Verificar pago": one manual lookup at pey for a pending sale, then the same idempotent
 * `applyPayment` the webhook uses. Never loops; settled sales never reach pey.
 */
export async function verifySalePayment(
  saleId: string,
  { claimVerify, applyPayment, listQrTransactions, onPaidWithInvoice, onPaidRestaurant, now = () => new Date(), log = () => {} }: VerifyDeps,
): Promise<VerifyOutcome> {
  const t0 = now();
  const claim = await claimVerify(saleId, t0, VERIFY_COOLDOWN_MS);
  if (claim.kind === "NOT_FOUND") return { kind: "NOT_FOUND" };
  if (claim.kind === "TOO_SOON") return { kind: "TOO_SOON", retryAfterSec: Math.max(1, Math.ceil(claim.retryAfterMs / 1000)) };

  const { sale } = claim;
  if (sale.status !== "PENDING") {
    return { kind: "DONE", result: "ALREADY_SETTLED", status: sale.status, checkedPey: false };
  }
  if (effectiveSaleStatus("PENDING", sale.expiresAt, t0) === "EXPIRED") {
    // An expired QR can't be paid anymore: the seller makes a new charge. Don't spend a pey call.
    return { kind: "DONE", result: "EXPIRED", status: "EXPIRED", checkedPey: false };
  }
  if (!sale.codiQrId) {
    return { kind: "DONE", result: "NO_QR", status: "PENDING", checkedPey: false };
  }

  const paid = firstPaid(await listQrTransactions(sale.codiQrId));
  if (!paid) {
    return { kind: "DONE", result: "NOT_PAID_YET", status: "PENDING", checkedPey: true };
  }

  const applied = await applyPayment(saleId, toVerifiedPayment(paid, sale.codiQrId, now()));
  if (!applied) return { kind: "NOT_FOUND" };

  const { decision, sale: before } = applied;
  if (decision.kind === "PAID" && shouldInvoice(before) && onPaidWithInvoice) {
    try {
      await onPaidWithInvoice(saleId);
    } catch (e) {
      log("invoice after verify failed", { saleId, error: e instanceof Error ? e.name : "unknown" });
    }
  }
  if (decision.kind === "PAID" && before.mode === "RESTAURANT" && onPaidRestaurant) {
    try {
      await onPaidRestaurant(saleId);
    } catch (e) {
      log("invoice request after verify failed", { saleId, error: e instanceof Error ? e.name : "unknown" });
    }
  }

  const status: SaleStatus =
    decision.kind === "PAID" ? "PAID" : decision.kind === "AMOUNT_MISMATCH" ? "AMOUNT_MISMATCH" : before.status;
  return { kind: "DONE", result: decision.kind, status, checkedPey: true };
}
