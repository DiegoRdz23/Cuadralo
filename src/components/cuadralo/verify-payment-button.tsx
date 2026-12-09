"use client";

import { RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { clientAuth } from "@/lib/firebase/client";
import { cn } from "@/lib/utils";

type Result =
  | "ALREADY_SETTLED"
  | "NOT_PAID_YET"
  | "PAID"
  | "AMOUNT_MISMATCH"
  | "ALREADY_APPLIED"
  | "DUPLICATE_PAYMENT"
  | "NO_QR"
  | "EXPIRED";

const RESULT_MESSAGE: Record<Result, string> = {
  PAID: "Pago encontrado. La venta ya está pagada.",
  ALREADY_APPLIED: "El pago ya estaba registrado.",
  ALREADY_SETTLED: "Esta venta ya no está pendiente.",
  DUPLICATE_PAYMENT: "El pago ya estaba registrado.",
  AMOUNT_MISMATCH: "Llegó un pago con monto distinto. Revísalo con tu cliente.",
  NOT_PAID_YET: "Aún no llega el pago a pey.",
  NO_QR: "Esta venta no tiene un cobro CoDi para revisar.",
  EXPIRED: "Este cobro ya venció. Genera uno nuevo.",
};

/** Client-side pause after each check; the server also enforces 15 s per sale. */
const COOLDOWN_MS = 15_000;

/**
 * "Verificar pago": one manual lookup at pey for a pending sale (no polling).
 * The new state reaches the screen through Firestore, like the webhook.
 */
export function VerifyPaymentButton({
  saleId,
  size = "default",
  className,
}: {
  saleId: string;
  /** "default" and "lg" keep the 44 px touch target (WCAG / CLAUDE.md §3.3). */
  size?: "default" | "lg";
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [coolingDown, setCoolingDown] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: "info" | "error" } | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  function pause(ms: number) {
    setCoolingDown(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCoolingDown(false), ms);
  }

  async function verify() {
    setBusy(true);
    setMessage(null);
    try {
      const token = await clientAuth().currentUser?.getIdToken();
      const res = await fetch(`/api/sales/${encodeURIComponent(saleId)}/verify`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token ?? ""}` },
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setMessage({ text: RESULT_MESSAGE[json?.result as Result] ?? "Listo.", tone: "info" });
        pause(COOLDOWN_MS);
      } else {
        const retry = Number(res.headers.get("Retry-After"));
        pause(Number.isFinite(retry) && retry > 0 ? retry * 1000 : COOLDOWN_MS);
        setMessage({ text: json?.error?.message ?? "No pudimos verificar el pago. Inténtalo de nuevo.", tone: "error" });
      }
    } catch {
      setMessage({ text: "Sin conexión. Revisa tu internet e inténtalo de nuevo.", tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cn("relative z-10 flex flex-wrap items-center gap-x-3 gap-y-1", className)}>
      <Button
        type="button"
        variant="outline"
        size={size}
        onClick={verify}
        disabled={busy || coolingDown}
      >
        <RefreshCw aria-hidden className={cn(busy && "animate-spin motion-reduce:animate-none")} />
        {busy ? "Verificando…" : "Verificar pago"}
      </Button>
      <p
        role="status"
        className={cn("text-sm", message?.tone === "error" ? "text-alert" : "text-muted-foreground", !message && "sr-only")}
      >
        {message?.text ?? ""}
      </p>
    </div>
  );
}
