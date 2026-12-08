import { Webhook } from "standardwebhooks";

/** codi.qr.payment_received / codi.pn.payment_received (CLAUDE.md §6.5). */
export interface PeyPaymentEvent {
  type: "codi.qr.payment_received" | "codi.pn.payment_received" | (string & {});
  amount: number;
  apiKeyId?: string;
  bankAccountId?: string;
  codiQrId?: string;
  concept?: string;
  /** Unix seconds. */
  datePaid?: number;
  numRef?: string;
  transactionId?: string;
  metadata?: {
    // clabe, bankCode, accountType, trackingKey also arrive here: never stored (§8.4).
    externalMetadata?: Record<string, string>;
    [k: string]: unknown;
  };
}

export const PAYMENT_EVENT_TYPES = new Set(["codi.qr.payment_received", "codi.pn.payment_received"]);

export class WebhookSignatureError extends Error {}

/** Verifies the Standard Webhooks signature over the raw body. Returns the event and its webhook-id. */
export function verifyPeyWebhook(
  raw: string,
  headers: Headers,
  secret: string,
): { webhookId: string; event: PeyPaymentEvent } {
  const h = {
    "webhook-id": headers.get("webhook-id") ?? "",
    "webhook-timestamp": headers.get("webhook-timestamp") ?? "",
    "webhook-signature": headers.get("webhook-signature") ?? "",
  };
  try {
    const event = new Webhook(secret).verify(raw, h) as PeyPaymentEvent;
    return { webhookId: h["webhook-id"], event };
  } catch {
    throw new WebhookSignatureError("invalid signature");
  }
}
