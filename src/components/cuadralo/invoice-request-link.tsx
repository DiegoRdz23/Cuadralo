"use client";

import { FileText } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { QrCode } from "@/components/cuadralo/qr-panel";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const noop = () => () => {};

/**
 * Modo B (H7): "Pide tu factura" on /cobro/[saleId] once a RESTAURANT sale is paid.
 * Diego mounts it with publicSales.invoiceLinkToken. The QR lets the customer open the
 * link on their own phone when the screen they paid from is the restaurant's.
 */
export function InvoiceRequestLink({ token, className }: { token: string; className?: string }) {
  const path = `/factura/${encodeURIComponent(token)}`;
  // Absolute URL for the QR, only on the client (no hydration mismatch).
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => null);

  return (
    <section
      aria-labelledby="invoice-request-title"
      className={cn("flex w-full flex-col items-center gap-4 rounded-2xl bg-sheet shadow-sheet px-6 py-6 text-center", className)}
    >
      <div className="flex flex-col items-center gap-1">
        <FileText aria-hidden className="size-8 text-ink" />
        <h2 id="invoice-request-title" className="text-xl font-semibold">
          ¿Necesitas factura?
        </h2>
        <p className="text-muted-foreground">Escanea con la cámara de tu celular o abre el enlace. Tienes 24 horas.</p>
      </div>
      {origin ? (
        // The QR is a shortcut to the same link below; hidden from screen readers (its label says "cobro").
        <div aria-hidden className="rounded-lg bg-white p-2 shadow-sheet">
          <QrCode value={`${origin}${path}`} size={180} />
        </div>
      ) : null}
      <Link href={path} className={cn(buttonVariants({ size: "lg" }))}>
        Pide tu factura
      </Link>
    </section>
  );
}
