import type { PeyPaymentEvent } from "@/lib/pey/webhook";
import type { SaleMode, SaleStatus } from "./types";

export type PaymentResult =
  | "PAID"
  | "DUPLICATE_PAYMENT"
  | "AMOUNT_MISMATCH"
  | "SALE_NOT_FOUND"
  | "IGNORED_TYPE"
  | "DUPLICATE_EVENT"
  | "ALREADY_APPLIED";

/** Only the fields we keep from a payment (§8.4: no clabe, bankCode, accountType, trackingKey). */
export interface Payment {
  transactionId: string | null;
  amount: number;
  paidAt: Date;
  codiQrId: string | null;
  numRef: string | null;
  /** Who reported it. Missing = webhook. */
  source?: PaymentSource;
}

export type PaymentSource = "WEBHOOK" | "VERIFY";

export interface SaleSnapshot {
  status: SaleStatus;
  amount: number;
  mode: SaleMode;
  hasCustomer: boolean;
  /** The payment already recorded on the sale (webhook or "Verificar pago"), if any. */
  peyTransactionId?: string | null;
  paidAtMs?: number | null;
  paidAmount?: number | null;
  paidVia?: PaymentSource | null;
}

export type PaymentDecision =
  | { kind: "PAID" }
  | { kind: "ALREADY_APPLIED" }
  | { kind: "DUPLICATE_PAYMENT" }
  | { kind: "AMOUNT_MISMATCH" };

const cents = (n: number) => Math.round(n * 100);

/**
 * True when `payment` is the one already recorded on the sale. The webhook and "Verificar pago" can both
 * report the same transfer; seeing it twice must not count as a second payment.
 * Match by pey transaction id. When one side came from "Verificar pago" we also accept the same paid
 * second and amount, in case the lookup's item id differs from the webhook's transactionId
 * (TODO(confirm) with pey). Two webhooks are only ever matched by id.
 */
export function isRecordedPayment(sale: SaleSnapshot, payment: Payment): boolean {
  if (sale.peyTransactionId && payment.transactionId && sale.peyTransactionId === payment.transactionId) return true;
  const viaVerify = sale.paidVia === "VERIFY" || payment.source === "VERIFY";
  return (
    viaVerify &&
    sale.paidAtMs != null &&
    sale.paidAmount != null &&
    Math.floor(sale.paidAtMs / 1000) === Math.floor(payment.paidAt.getTime() / 1000) &&
    cents(sale.paidAmount) === cents(payment.amount)
  );
}

/** Pure business rule (§8.3). A second payment to the same QR never invoices twice. */
export function decidePayment(sale: SaleSnapshot, payment: Payment): PaymentDecision {
  if (sale.status === "PAID" || sale.status === "AMOUNT_MISMATCH") {
    return isRecordedPayment(sale, payment) ? { kind: "ALREADY_APPLIED" } : { kind: "DUPLICATE_PAYMENT" };
  }
  if (cents(payment.amount) !== cents(sale.amount)) return { kind: "AMOUNT_MISMATCH" };
  return { kind: "PAID" };
}

export function toPayment(event: PeyPaymentEvent, now: Date): Payment {
  return {
    transactionId: event.transactionId ?? null,
    amount: Number(event.amount),
    paidAt: typeof event.datePaid === "number" ? new Date(event.datePaid * 1000) : now,
    codiQrId: event.codiQrId ?? null,
    numRef: event.numRef ?? null,
  };
}

/** Mode A with tax data gets its CFDI right after the payment is marked (H6). */
export function shouldInvoice(sale: SaleSnapshot): boolean {
  return sale.mode === "VENDOR" && sale.hasCustomer;
}

export interface PaymentStore {
  /** Creates webhookEvents/{id}; false if it already existed (idempotency). */
  claimEvent(webhookId: string, type: string): Promise<boolean>;
  releaseEvent(webhookId: string): Promise<void>;
  finishEvent(webhookId: string, result: PaymentResult, saleId: string | null): Promise<void>;
  /** By externalMetadata.saleId first, else by numRef (+ codiQrId). */
  findSaleId(ref: { saleId?: string; numRef: string | null; codiQrId: string | null }): Promise<string | null>;
  /** Reads the sale and applies decidePayment atomically. */
  applyPayment(saleId: string, payment: Payment): Promise<{ decision: PaymentDecision; sale: SaleSnapshot } | null>;
}

export interface HandlePaymentDeps {
  store: PaymentStore;
  /** Mode A with tax data: issue the CFDI (H6). Failures never revert the payment. */
  onPaidWithInvoice?: (saleId: string) => Promise<void>;
  /** Mode B (H7): create the one-use /factura/[token] link. Failures never revert the payment. */
  onPaidRestaurant?: (saleId: string) => Promise<unknown>;
  now?: () => Date;
  log?: (msg: string, data: Record<string, unknown>) => void;
}

/** Webhook handler core: idempotent by webhook-id, then by sale state. */
export async function handlePaymentEvent(
  webhookId: string,
  event: PeyPaymentEvent,
  { store, onPaidWithInvoice, onPaidRestaurant, now = () => new Date(), log = () => {} }: HandlePaymentDeps,
): Promise<{ result: PaymentResult; saleId: string | null }> {
  if (!(await store.claimEvent(webhookId, String(event.type)))) {
    return { result: "DUPLICATE_EVENT", saleId: null };
  }

  try {
    if (event.type !== "codi.qr.payment_received" && event.type !== "codi.pn.payment_received") {
      await store.finishEvent(webhookId, "IGNORED_TYPE", null);
      log("ignored webhook type", { type: event.type });
      return { result: "IGNORED_TYPE", saleId: null };
    }

    const payment = toPayment(event, now());
    const saleId = await store.findSaleId({
      saleId: event.metadata?.externalMetadata?.saleId,
      numRef: payment.numRef,
      codiQrId: payment.codiQrId,
    });
    const applied = saleId ? await store.applyPayment(saleId, payment) : null;

    if (!saleId || !applied) {
      await store.finishEvent(webhookId, "SALE_NOT_FOUND", saleId);
      log("payment for unknown sale", { numRef: payment.numRef, codiQrId: payment.codiQrId });
      return { result: "SALE_NOT_FOUND", saleId };
    }

    const result = applied.decision.kind;
    await store.finishEvent(webhookId, result, saleId);

    if (result === "PAID" && shouldInvoice(applied.sale) && onPaidWithInvoice) {
      try {
        await onPaidWithInvoice(saleId);
      } catch (e) {
        log("invoice after payment failed", { saleId, error: e instanceof Error ? e.name : "unknown" });
      }
    }
    if (result === "PAID" && applied.sale.mode === "RESTAURANT" && onPaidRestaurant) {
      try {
        await onPaidRestaurant(saleId);
      } catch (e) {
        log("invoice request after payment failed", { saleId, error: e instanceof Error ? e.name : "unknown" });
      }
    }
    return { result, saleId };
  } catch (e) {
    await store.releaseEvent(webhookId).catch(() => {});
    throw e;
  }
}
