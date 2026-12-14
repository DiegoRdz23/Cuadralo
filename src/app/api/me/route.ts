import { connection } from "next/server";
import { EnvError } from "@/env";
import { AuthError, requireSession, sellerCanCharge } from "@/lib/auth/seller";

/** GET /api/me → { canCharge } for the signed-in account. The panel uses it to show the "coming soon" notice. */
export async function GET(req: Request) {
  await connection();
  const headers = { "Cache-Control": "no-store" };
  try {
    const { email } = await requireSession(req);
    return Response.json({ canCharge: sellerCanCharge(email) }, { headers });
  } catch (e) {
    if (e instanceof AuthError) {
      return Response.json({ error: { code: "UNAUTHORIZED", message: e.message } }, { status: e.status, headers });
    }
    if (e instanceof EnvError) {
      console.error("missing env", { keys: e.missing });
      return Response.json({ error: { code: "NOT_CONFIGURED", message: "El servidor aún no está configurado." } }, { status: 503, headers });
    }
    console.error("GET /api/me failed", { name: e instanceof Error ? e.name : "unknown" });
    return Response.json({ error: { code: "INTERNAL", message: "Inténtalo de nuevo." } }, { status: 500, headers });
  }
}
