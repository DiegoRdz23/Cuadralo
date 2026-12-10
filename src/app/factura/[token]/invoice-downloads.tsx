"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

/** PDF/XML for the customer: asks the server for a fresh signed URL each time (never stored). */
export function InvoiceDownloads({ token }: { token: string }) {
  const [pending, setPending] = useState<"pdf" | "xml" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function download(format: "pdf" | "xml") {
    setPending(format);
    setError(null);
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
      <p role="status" className="text-sm font-medium text-alert">
        {error}
      </p>
    </div>
  );
}
