import { EnvError } from "@/env";
import { resendInvoiceForToken } from "@/lib/invoice-requests";
import { resendResponse } from "@/lib/invoices/resend-response";

function fail(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

/**
 * POST /api/invoice-requests/[token]/resend → { maskedEmail }. "Reenviar a mi correo" on /factura/[token].
 * Works after the link was used (that is the point), only while the downloads are allowed, only to the
 * email the customer typed, and at most once every 15 minutes per sale.
 */
export async function POST(_req: Request, ctx: RouteContext<"/api/invoice-requests/[token]/resend">) {
  try {
    const { token } = await ctx.params;
    return resendResponse(await resendInvoiceForToken(token), "customer");
  } catch (e) {
    if (e instanceof EnvError || (e instanceof Error && e.name === "EnvError")) {
      return fail(503, "NOT_CONFIGURED", "La facturación aún no está disponible. Inténtalo más tarde.");
    }
    console.error("invoice resend (token) failed", { name: e instanceof Error ? e.name : "unknown" });
    return fail(500, "INTERNAL", "No pudimos reenviar tu factura. Inténtalo de nuevo.");
  }
}
