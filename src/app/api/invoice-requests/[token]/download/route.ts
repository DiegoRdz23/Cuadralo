import { z } from "zod";
import { EnvError } from "@/env";
import { getInvoiceDownloadForToken } from "@/lib/invoice-requests";
import { InvoiceProviderError } from "@/lib/invoices";

function fail(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

const bodySchema = z.object({ format: z.enum(["pdf", "xml"]) });

/**
 * POST /api/invoice-requests/[token]/download { format } → { url, expiresAt }.
 * Only after the customer's CFDI is issued. The signed URL is never stored.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/invoice-requests/[token]/download">) {
  try {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "INVALID_INPUT", "Elige PDF o XML.");

    const { token } = await ctx.params;
    const res = await getInvoiceDownloadForToken(token, parsed.data.format);
    if (!res.ok) {
      return res.reason === "NOT_FOUND"
        ? fail(404, "NOT_FOUND", "Este enlace de factura no existe.")
        : fail(409, "NOT_ISSUED", "Tu factura aún no está lista para descargar.");
    }
    return Response.json({ url: res.url, expiresAt: res.expiresAt });
  } catch (e) {
    if (e instanceof InvoiceProviderError) {
      console.error("invoice download (token) failed", { status: e.status, code: e.code, logId: e.logId });
      return fail(502, "PROVIDER_ERROR", "No pudimos obtener el archivo. Inténtalo de nuevo en un momento.");
    }
    if (e instanceof EnvError || (e instanceof Error && e.name === "EnvError")) {
      return fail(503, "NOT_CONFIGURED", "La facturación aún no está disponible. Inténtalo más tarde.");
    }
    console.error("invoice download (token) failed", { name: e instanceof Error ? e.name : "unknown" });
    return fail(500, "INTERNAL", "No pudimos obtener el archivo. Inténtalo de nuevo.");
  }
}
