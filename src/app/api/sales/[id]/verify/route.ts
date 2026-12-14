import { after } from "next/server";
import { EnvError, peyEnv } from "@/env";
import { requireOwnSale } from "@/lib/auth/sale-owner";
import { AuthError, requireSeller } from "@/lib/auth/seller";
import { adminDb } from "@/lib/firebase/admin";
import { createInvoiceRequestForSale } from "@/lib/invoice-requests";
import { issueInvoiceForSale } from "@/lib/invoices";
import { PeyClient, PeyError } from "@/lib/pey/client";
import { firestorePaymentStore, firestoreVerifyClaim } from "@/lib/sales/firestore-payment-store";
import { verifySalePayment } from "@/lib/sales/verify";

function fail(status: number, code: string, message: string, headers?: HeadersInit) {
  return Response.json({ error: { code, message } }, { status, headers });
}

/**
 * POST /api/sales/[id]/verify → "Verificar pago" (CLAUDE.md §9.2).
 * One GET /transaction/codi/qr/{id} at pey per click, at most once every 15 s per sale; settled sales skip pey.
 * Response: { status, result, checkedPey }.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const seller = await requireSeller(req);
    await requireOwnSale(id, seller.uid);
  } catch (e) {
    if (e instanceof AuthError) return fail(e.status, e.status === 404 ? "NOT_FOUND" : "UNAUTHORIZED", e.message);
    console.error("verify auth failed", { name: e instanceof Error ? e.name : "unknown" });
    return fail(500, "INTERNAL", "No pudimos verificar tu sesión. Inténtalo de nuevo.");
  }

  try {
    const env = peyEnv();
    const pey = new PeyClient({ apiKey: env.PEY_API_KEY, baseUrl: env.PEY_API_BASE });
    const db = adminDb();

    const out = await verifySalePayment(id, {
      claimVerify: firestoreVerifyClaim(db),
      applyPayment: firestorePaymentStore(db).applyPayment,
      listQrTransactions: (qrId) => pey.getCodiQrTransactions(qrId),
      // Same as the webhook: invoice after the response; the payment stays PAID if stamping fails.
      onPaidWithInvoice: async (saleId) => {
        after(() => issueInvoiceForSale(saleId));
      },
      // Modo B (H7): same as the webhook, so /cobro shows "Pide tu factura" when the payment arrives this way.
      onPaidRestaurant: createInvoiceRequestForSale,
      log: (msg, data) => console.warn(msg, data),
    });

    if (out.kind === "NOT_FOUND") return fail(404, "NOT_FOUND", "No encontramos esa venta.");
    if (out.kind === "TOO_SOON") {
      return fail(
        429,
        "TOO_SOON",
        `Acabamos de revisar este cobro. Vuelve a intentar en ${out.retryAfterSec} s.`,
        { "Retry-After": String(out.retryAfterSec) },
      );
    }
    console.info("verify payment", { saleId: id, result: out.result, checkedPey: out.checkedPey });
    return Response.json({ status: out.status, result: out.result, checkedPey: out.checkedPey });
  } catch (e) {
    if (e instanceof PeyError) {
      console.error("pey getCodiQrTransactions failed", { status: e.status, type: e.type, requestId: e.requestId });
      if (e.status === 404) return fail(502, "PEY_NOT_FOUND", "pey no encontró este cobro. Si la API key cambió, este QR es de la cuenta anterior.");
      if (e.status === 429) return fail(429, "PEY_CALL_LIMIT_REACHED", "pey pidió esperar un poco. Inténtalo de nuevo en unos minutos.");
      if (e.type === "NETWORK_ERROR") return fail(502, "PEY_NETWORK_ERROR", e.userMessage);
      return fail(502, `PEY_${e.type}`, "pey no pudo consultar el cobro. Inténtalo de nuevo en un momento.");
    }
    if (e instanceof EnvError) {
      console.error("missing env", { keys: e.missing });
      return fail(503, "NOT_CONFIGURED", "La verificación aún no está configurada en el servidor (falta la API key de pey).");
    }
    console.error("verify failed", { name: e instanceof Error ? e.name : "unknown" });
    return fail(500, "INTERNAL", "No pudimos verificar el pago. Inténtalo de nuevo.");
  }
}
