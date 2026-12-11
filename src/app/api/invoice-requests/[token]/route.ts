import { EnvError } from "@/env";
import { submitInvoiceRequest } from "@/lib/invoice-requests";
import { fiscalCustomerSchema } from "@/lib/invoices/validation";
import { fieldErrors } from "@/lib/sales/schema";

function fail(status: number, code: string, message: string, extra?: Record<string, unknown>) {
  return Response.json({ error: { code, message, ...extra } }, { status });
}

const BLOCKED = {
  NOT_FOUND: [404, "Este enlace de factura no existe. Pide al negocio un enlace nuevo."],
  NOT_PAID: [409, "Esta cuenta aún no aparece como pagada."],
  USED: [409, "Ya se pidió la factura con este enlace. Revisa tu correo."],
  EXPIRED: [410, "Este enlace venció (dura 24 horas). Pide tu factura directamente al negocio."],
} as const;

/**
 * POST /api/invoice-requests/[token] (Modo B). Auth = the one-use token from /cobro.
 * Body: { legalName, taxId, taxSystem, zip, email, cfdiUse } → saves it once and stamps the CFDI.
 * 200 { outcome: ISSUED | PENDING | IN_PROGRESS | FAILED, error? }.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/invoice-requests/[token]">) {
  try {
    const { token } = await ctx.params;
    const parsed = fiscalCustomerSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return fail(400, "INVALID_INPUT", "Revisa tus datos fiscales.", { fields: fieldErrors(parsed.error) });
    }

    const res = await submitInvoiceRequest(token, parsed.data);
    if (!res.ok) {
      const [status, message] = BLOCKED[res.reason];
      return fail(status, res.reason, message);
    }
    return Response.json({ outcome: res.outcome, ...(res.error ? { error: res.error } : {}) });
  } catch (e) {
    if (e instanceof EnvError) {
      console.error("missing env", { keys: e.missing });
      return fail(503, "NOT_CONFIGURED", "La facturación aún no está disponible. Inténtalo más tarde.");
    }
    // No tax data in logs.
    console.error("POST /api/invoice-requests failed", { name: e instanceof Error ? e.name : "unknown" });
    return fail(500, "INTERNAL", "No pudimos pedir tu factura. Inténtalo de nuevo.");
  }
}
