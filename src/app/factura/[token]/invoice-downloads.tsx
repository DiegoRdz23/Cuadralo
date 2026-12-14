"use client";

import { Download, Mail } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

/**
 * PDF/XML for the customer: asks the server for a fresh signed URL each time (never stored).
 * "Reenviar a mi correo" emails the CFDI again to the address they typed in the form.
 */
export function InvoiceDownloads({ token }: { token: string }) {
  const [pending, setPending] = useState<"pdf" | "xml" | "resend" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);

  async function resend() {
    setPending("resend");
    setError(null);
    setSent(null);
    try {
      const res = await fetch(`/api/invoice-requests/${encodeURIComponent(token)}/resend`, { method: "POST" });
      const json = await res.json().catch(() => null);
      if (res.ok && typeof json?.maskedEmail === "string") {
        setSent(`Te la reenviamos a ${json.maskedEmail}. Revisa también tu carpeta de spam.`);
      } else {
        setError(json?.error?.message ?? "No pudimos reenviar tu factura. Inténtalo de nuevo.");
      }
    } catch {
      setError("Sin conexión. Revisa tu internet e inténtalo de nuevo.");
    } finally {
      setPending(null);
    }
  }

  async function download(format: "pdf" | "xml") {
    setPending(format);
    setError(null);
    setSent(null);
    try {
      const res = await fetch(`/api/invoice-requests/${encodeURIComponent(token)}/download`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.url) {
        setError(json?.error?.message ?? "No pudimos obtener el archivo. Inténtalo de nuevo.");
        return;
      }
      window.location.assign(json.url);
    } catch {
      setError("Sin conexión. Revisa tu internet e inténtalo de nuevo.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="mt-2 flex flex-col items-center gap-2">
      <div className="flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={() => download("pdf")} disabled={pending !== null}>
          <Download aria-hidden />
          {pending === "pdf" ? "Descargando…" : "Descargar PDF"}
        </Button>
        <Button size="lg" variant="outline" onClick={() => download("xml")} disabled={pending !== null}>
          <Download aria-hidden />
          {pending === "xml" ? "Descargando…" : "Descargar XML"}
        </Button>
      </div>
      <Button variant="ghost" onClick={resend} disabled={pending !== null}>
        <Mail aria-hidden />
        {pending === "resend" ? "Reenviando…" : "¿No te llegó? Reenviar a mi correo"}
      </Button>
      <p role="status" className={error ? "text-sm font-medium text-alert" : "text-sm text-muted-foreground"}>
        {error ?? sent}
      </p>
    </div>
  );
}
