import { requireOwnSale } from "@/lib/auth/sale-owner";
import { AuthError, requireSeller } from "@/lib/auth/seller";
import { resendInvoiceEmail } from "@/lib/invoices";
import { resendResponse } from "@/lib/invoices/resend-response";

function fail(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

/**
 * POST /api/sales/[id]/invoice/resend → { maskedEmail }. "Reenviar factura" from the panel:
 * emails the issued CFDI again to the customer's stored email. No body: the address never comes from the request.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const seller = await requireSeller(req);
    await requireOwnSale(id, seller.uid);
  } catch (e) {
    if (e instanceof AuthError) return fail(e.status, e.status === 404 ? "NOT_FOUND" : "UNAUTHORIZED", e.message);
    console.error("invoice resend auth failed", { name: e instanceof Error ? e.name : "unknown" });
    return fail(500, "INTERNAL", "No pudimos verificar tu sesión. Inténtalo de nuevo.");
  }

  try {
    return resendResponse(await resendInvoiceEmail(id), "seller");
  } catch (e) {
    if (e instanceof Error && e.name === "EnvError") {
      return fail(503, "NOT_CONFIGURED", "La facturación aún no está configurada (falta FACTURAPI_KEY).");
    }
    console.error("invoice resend failed", { name: e instanceof Error ? e.name : "unknown" });
    return fail(500, "INTERNAL", "No pudimos reenviar la factura. Inténtalo de nuevo.");
  }
}
