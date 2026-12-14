import type { ResendResult } from "./service";

/** Who is asking: the seller's panel or the customer's /factura link. The wording changes, the rules don't. */
export type ResendAudience = "seller" | "customer";

function fail(status: number, code: string, message: string, headers?: HeadersInit) {
  return Response.json({ error: { code, message } }, { status, headers });
}

/** Maps a resend result to the JSON shape every route in the app uses. */
export function resendResponse(res: ResendResult, audience: ResendAudience): Response {
  if (res.ok) return Response.json({ maskedEmail: res.maskedEmail });
  switch (res.reason) {
    case "NOT_FOUND":
      return fail(404, "NOT_FOUND", audience === "seller" ? "No encontramos esa venta." : "Este enlace de factura no existe.");
    case "NOT_ISSUED":
      return fail(409, "NOT_ISSUED", audience === "seller" ? "La factura de esta venta aún no está timbrada." : "Tu factura aún no está lista.");
    case "NO_EMAIL":
      return fail(409, "NO_EMAIL", "Esta factura no tiene un correo para reenviarla. Descárgala en PDF.");
    case "TOO_SOON": {
      const seconds = Math.max(1, Math.ceil((res.retryAfterMs ?? 15 * 60_000) / 1000));
      const minutes = Math.ceil(seconds / 60);
      const wait = minutes === 1 ? "1 minuto" : `${minutes} minutos`;
      return fail(429, "TOO_SOON", `La factura ya se reenvió hace poco. Puedes volver a reenviarla en ${wait}.`, {
        "Retry-After": String(seconds),
      });
    }
    case "SEND_FAILED":
      // The provider's message can mention our keys: only the seller sees it.
      return fail(
        502,
        "SEND_FAILED",
        audience === "seller"
          ? `No se pudo reenviar la factura. ${res.error}`
          : "No pudimos reenviar tu factura. Inténtalo en unos minutos o descárgala en PDF.",
      );
  }
}
