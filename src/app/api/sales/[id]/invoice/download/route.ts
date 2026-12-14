import { z } from "zod";
import { requireOwnSale } from "@/lib/auth/sale-owner";
import { AuthError, requireSeller } from "@/lib/auth/seller";
import { getInvoiceDownloadUrl, InvoiceProviderError } from "@/lib/invoices";

function fail(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

const bodySchema = z.object({ format: z.enum(["pdf", "xml"]) });

/**
 * POST /api/sales/[id]/invoice/download { format } → { url, expiresAt }.
 * The URL is a short-lived signed link from Facturapi; it is never stored.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const seller = await requireSeller(req);
    await requireOwnSale(id, seller.uid);
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "INVALID_INPUT", "Elige PDF o XML.");

    const res = await getInvoiceDownloadUrl(id, parsed.data.format);
    if (!res.ok) {
      return res.reason === "NOT_FOUND"
        ? fail(404, "NOT_FOUND", "No encontramos esa venta.")
        : fail(409, "NOT_ISSUED", "La factura de esta venta aún no está timbrada.");
    }
    return Response.json({ url: res.url, expiresAt: res.expiresAt });
  } catch (e) {
    if (e instanceof AuthError) return fail(e.status, e.status === 404 ? "NOT_FOUND" : "UNAUTHORIZED", e.message);
    if (e instanceof InvoiceProviderError) {
      console.error("invoice download failed", { status: e.status, code: e.code, logId: e.logId });
      return fail(502, "PROVIDER_ERROR", e.userMessage);
    }
    if (e instanceof Error && e.name === "EnvError") {
      return fail(503, "NOT_CONFIGURED", "La facturación aún no está configurada (falta FACTURAPI_KEY).");
    }
    console.error("invoice download failed", { name: e instanceof Error ? e.name : "unknown" });
    return fail(500, "INTERNAL", "No pudimos obtener la factura. Inténtalo de nuevo.");
  }
}
