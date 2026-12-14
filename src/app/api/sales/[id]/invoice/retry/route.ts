import { requireOwnSale } from "@/lib/auth/sale-owner";
import { AuthError, requireSeller } from "@/lib/auth/seller";
import { issueInvoiceForSale } from "@/lib/invoices";

function fail(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

const SKIP_MESSAGES: Record<string, [number, string]> = {
  NOT_FOUND: [404, "No encontramos esa venta."],
  NOT_PAID: [409, "La venta aún no está pagada; la factura sale cuando llegue el pago."],
  NO_CUSTOMER: [409, "Esta venta no tiene datos fiscales del cliente."],
  IN_PROGRESS: [409, "La factura ya se está timbrando. Espera unos segundos."],
};

/** POST /api/sales/[id]/invoice/retry → "Reintentar factura" from the panel. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const seller = await requireSeller(req);
    await requireOwnSale(id, seller.uid);
  } catch (e) {
    if (e instanceof AuthError) return fail(e.status, e.status === 404 ? "NOT_FOUND" : "UNAUTHORIZED", e.message);
    console.error("invoice retry auth failed", { name: e instanceof Error ? e.name : "unknown" });
    return fail(500, "INTERNAL", "No pudimos verificar tu sesión. Inténtalo de nuevo.");
  }

  const result = await issueInvoiceForSale(id);

  const skip = SKIP_MESSAGES[result.outcome];
  if (skip) return fail(skip[0], result.outcome, skip[1]);
  if (result.outcome === "FAILED") return fail(502, "INVOICE_FAILED", result.error ?? "No se pudo timbrar la factura.");
  // ISSUED, ALREADY_ISSUED or PENDING (Facturapi will finish it; retry later checks it).
  return Response.json({ outcome: result.outcome });
}
