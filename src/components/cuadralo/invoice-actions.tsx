"use client";

import { Download, Mail, RotateCw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { clientAuth } from "@/lib/firebase/client";
import type { InvoiceStatus } from "@/lib/sales/types";
import { cn } from "@/lib/utils";

type Busy = null | "retry" | "pdf" | "xml" | "resend";

async function authHeader(): Promise<Record<string, string>> {
  const token = await clientAuth().currentUser?.getIdToken();
  return { Authorization: `Bearer ${token ?? ""}` };
}

/**
 * Panel actions for a sale's CFDI (H6): "Reintentar factura" when stamping failed,
 * PDF / XML and "Reenviar" (email it again to the customer's stored address) when issued. Download links are short-lived and never stored: each click asks for a fresh one.
 * The new invoice state reaches the row through Firestore, like everything else in the panel.
 */
export function InvoiceActions({
  saleId,
  invoice,
  emailError,
  className,
  demo = false,
}: {
  saleId: string;
  invoice: InvoiceStatus;
  /** Set when the CFDI was issued but the email to the customer failed. */
  emailError?: string;
  className?: string;
  /** Landing example: the buttons can be pressed but do nothing. */
  demo?: boolean;
}) {
  const [busy, setBusy] = useState<Busy>(null);
  const [message, setMessage] = useState<{ text: string; tone: "info" | "error" } | null>(null);

  if (invoice !== "FAILED" && invoice !== "ISSUED") return null;

  async function retry() {
    if (demo) return;
    setBusy("retry");
    setMessage(null);
    try {
      const res = await fetch(`/api/sales/${encodeURIComponent(saleId)}/invoice/retry`, {
        method: "POST",
        headers: await authHeader(),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setMessage({
          text: json?.outcome === "PENDING" ? "Facturapi la está timbrando. Se actualiza sola." : "Factura timbrada.",
          tone: "info",
        });
      } else {
        setMessage({ text: json?.error?.message ?? "No pudimos reintentar la factura. Inténtalo de nuevo.", tone: "error" });
      }
    } catch {
      setMessage({ text: "Sin conexión. Revisa tu internet e inténtalo de nuevo.", tone: "error" });
    } finally {
      setBusy(null);
    }
  }

  async function resend() {
    if (demo) return;
    setBusy("resend");
    setMessage(null);
    try {
      const res = await fetch(`/api/sales/${encodeURIComponent(saleId)}/invoice/resend`, {
        method: "POST",
        headers: await authHeader(),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && typeof json?.maskedEmail === "string") {
        setMessage({ text: `Factura reenviada a ${json.maskedEmail}.`, tone: "info" });
      } else {
        setMessage({ text: json?.error?.message ?? "No pudimos reenviar la factura. Inténtalo de nuevo.", tone: "error" });
      }
    } catch {
      setMessage({ text: "Sin conexión. Revisa tu internet e inténtalo de nuevo.", tone: "error" });
    } finally {
      setBusy(null);
    }
  }

  async function download(format: "pdf" | "xml") {
    if (demo) return;
    setBusy(format);
    setMessage(null);
    // Open the tab inside the click so the browser doesn't block it; point it at the file once we have the link.
    const tab = window.open("", "_blank");
    try {
      const res = await fetch(`/api/sales/${encodeURIComponent(saleId)}/invoice/download`, {
        method: "POST",
        headers: { ...(await authHeader()), "Content-Type": "application/json" },
        body: JSON.stringify({ format }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && typeof json?.url === "string") {
        if (tab) {
          tab.opener = null;
          tab.location.href = json.url;
        } else {
          window.location.assign(json.url);
        }
      } else {
        tab?.close();
        setMessage({ text: json?.error?.message ?? "No pudimos obtener la factura. Inténtalo de nuevo.", tone: "error" });
      }
    } catch {
      tab?.close();
      setMessage({ text: "Sin conexión. Revisa tu internet e inténtalo de nuevo.", tone: "error" });
    } finally {
      setBusy(null);
    }
  }

  const note = message ?? (invoice === "ISSUED" && emailError ? { text: emailError, tone: "error" as const } : null);

  return (
    // Above the row's stretched link (z-10) so the buttons stay clickable.
    <div className={cn("relative z-10 flex flex-wrap items-center gap-x-3 gap-y-1", className)}>
      {invoice === "FAILED" ? (
        <Button type="button" variant="outline" onClick={retry} disabled={busy !== null}>
          <RotateCw aria-hidden className={cn(busy === "retry" && "animate-spin motion-reduce:animate-none")} />
          {busy === "retry" ? "Reintentando…" : "Reintentar factura"}
        </Button>
      ) : (
        <>
          <Button type="button" variant="outline" onClick={() => download("pdf")} disabled={busy !== null}>
            <Download aria-hidden />
            {busy === "pdf" ? "Abriendo…" : "PDF"}
            <span className="sr-only"> de la factura</span>
          </Button>
          <Button type="button" variant="outline" onClick={() => download("xml")} disabled={busy !== null}>
            <Download aria-hidden />
            {busy === "xml" ? "Abriendo…" : "XML"}
            <span className="sr-only"> de la factura</span>
          </Button>
          <Button type="button" variant="outline" onClick={resend} disabled={busy !== null}>
            <Mail aria-hidden />
            {busy === "resend" ? "Reenviando…" : "Reenviar"}
            <span className="sr-only"> la factura al correo del cliente</span>
          </Button>
        </>
      )}
      <p
        role="status"
        className={cn("text-sm", note?.tone === "error" ? "text-alert" : "text-muted-foreground", !note && "sr-only")}
      >
        {note?.text ?? ""}
      </p>
    </div>
  );
}
