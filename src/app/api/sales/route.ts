import { EnvError, peyEnv } from "@/env";
import { AuthError, requireSeller } from "@/lib/auth/seller";
import { adminDb } from "@/lib/firebase/admin";
import { PeyClient, PeyError } from "@/lib/pey/client";
import { firestoreSalesStore } from "@/lib/sales/firestore-store";
import { createSaleSchema, fieldErrors } from "@/lib/sales/schema";
import { createSale } from "@/lib/sales/service";

function fail(status: number, code: string, message: string, extra?: Record<string, unknown>) {
  return Response.json({ error: { code, message, ...extra } }, { status });
}

/** POST /api/sales → creates the sale and its CoDi QR. Body: { concept, amount, mode?, customer? }. */
export async function POST(req: Request) {
  try {
    const seller = await requireSeller(req);

    const body: unknown = await req.json().catch(() => null);
    const parsed = createSaleSchema.safeParse(body);
    if (!parsed.success) {
      return fail(400, "INVALID_INPUT", "Revisa los datos de la venta.", { fields: fieldErrors(parsed.error) });
    }

    const env = peyEnv();
    const pey = new PeyClient({ apiKey: env.PEY_API_KEY, baseUrl: env.PEY_API_BASE });
    const { saleId } = await createSale(parsed.data, seller.uid, { store: firestoreSalesStore(adminDb()), pey });

    return Response.json({ saleId }, { status: 201 });
  } catch (e) {
    if (e instanceof AuthError) return fail(e.status, "UNAUTHORIZED", e.message);
    if (e instanceof PeyError) {
      // No payload or personal data in logs.
      console.error("pey createCodiQr failed", { status: e.status, type: e.type, requestId: e.requestId });
      const status = e.status === 429 ? 429 : e.status === 503 ? 503 : 502;
      return fail(status, `PEY_${e.type}`, e.userMessage);
    }
    if (e instanceof EnvError) {
      console.error("missing env", { keys: e.missing });
      return fail(503, "NOT_CONFIGURED", "El cobro aún no está configurado en el servidor (falta la API key de pey).");
    }
    console.error("POST /api/sales failed", { name: e instanceof Error ? e.name : "unknown" });
    return fail(500, "INTERNAL", "No pudimos crear la venta. Inténtalo de nuevo.");
  }
}
