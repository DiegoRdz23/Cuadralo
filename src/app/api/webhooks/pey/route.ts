import { after } from "next/server";
import { EnvError, peyWebhookEnv } from "@/env";
import { adminDb } from "@/lib/firebase/admin";
import { createInvoiceRequestForSale } from "@/lib/invoice-requests";
import { issueInvoiceForSale } from "@/lib/invoices";
import { verifyPeyWebhook, WebhookSignatureError } from "@/lib/pey/webhook";
import { firestorePaymentStore } from "@/lib/sales/firestore-payment-store";
import { handlePaymentEvent } from "@/lib/sales/payments";

/**
 * POST /api/webhooks/pey: pey signs with Standard Webhooks.
 * 2xx = processed (or safely ignored); 5xx = let pey retry. TODO(confirm): pey retry policy and timeout.
 */
export async function POST(req: Request) {
  const raw = await req.text();

  let secret: string;
  try {
    secret = peyWebhookEnv().PEY_WEBHOOK_SECRET;
  } catch (e) {
    if (e instanceof EnvError) {
      console.error("missing env", { keys: e.missing });
      return new Response("not configured", { status: 503 });
    }
    throw e;
  }

  let verified: ReturnType<typeof verifyPeyWebhook>;
  try {
    verified = verifyPeyWebhook(raw, req.headers, secret);
  } catch (e) {
    if (e instanceof WebhookSignatureError) return new Response("invalid signature", { status: 401 });
    throw e;
  }

  try {
    const { result, saleId } = await handlePaymentEvent(verified.webhookId, verified.event, {
      store: firestorePaymentStore(adminDb()),
      // Invoice after the 2xx so pey gets a fast answer; the payment stays PAID if stamping fails.
      onPaidWithInvoice: async (id) => {
        after(() => issueInvoiceForSale(id));
      },
      // Modo B (H7): the "Pide tu factura" link must exist when /cobro flips to paid, so it runs before the 2xx.
      onPaidRestaurant: createInvoiceRequestForSale,
      log: (msg, data) => console.warn(msg, data),
    });
    // No payload, bank or tax data in logs (§8.4).
    console.info("pey webhook", { type: verified.event.type, result, saleId });
    return new Response("ok");
  } catch (e) {
    console.error("pey webhook failed", { error: e instanceof Error ? e.name : "unknown" });
    return new Response("error", { status: 500 });
  }
}
