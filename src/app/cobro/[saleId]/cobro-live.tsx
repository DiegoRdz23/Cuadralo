"use client";

import { doc, onSnapshot, type Timestamp } from "firebase/firestore";
import { CalendarX, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CountdownRing } from "@/components/cuadralo/countdown-ring";
import { LoadingState } from "@/components/cuadralo/loading-state";
import { InvoiceRequestLink } from "@/components/cuadralo/invoice-request-link";
import { Logo } from "@/components/cuadralo/logo";
import { Money } from "@/components/cuadralo/money";
import { PaidMark } from "@/components/cuadralo/paid-mark";
import { QrPanel } from "@/components/cuadralo/qr-panel";
import { SaleStatusPill } from "@/components/cuadralo/status-pill";
import { VerifyPaymentButton } from "@/components/cuadralo/verify-payment-button";
import { buttonVariants } from "@/components/ui/button";
import { clientDb } from "@/lib/firebase/client";
import { useAuthUser } from "@/lib/firebase/use-auth";
import { cn } from "@/lib/utils";
import { formatCountdown } from "@/lib/sales/countdown";
import { SALE_EXPIRATION_SECONDS } from "@/lib/sales/service";
import { effectiveSaleStatus, type SaleMode, type SaleStatus } from "@/lib/sales/types";

interface PublicSale {
  status: SaleStatus;
  amount: number;
  concept: string;
  qrString: string;
  mode: SaleMode;
  expiresAt: Timestamp;
  /** Modo B (H7): one-use /factura/[token] link, set by the server once a RESTAURANT sale is paid. */
  invoiceLinkToken?: string;
}

type State = { kind: "loading" } | { kind: "missing" } | { kind: "error" } | { kind: "ready"; sale: PublicSale };

/** Public charge screen: listens to publicSales/{id} (no polling to pey). */
export function CobroLive({ saleId }: { saleId: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [now, setNow] = useState<number | null>(null);
  // Only the signed-in seller gets panel links; the paying customer just sees the receipt.
  const seller = useAuthUser();

  useEffect(
    () =>
      onSnapshot(
        doc(clientDb(), "publicSales", saleId),
        (snap) => setState(snap.exists() ? { kind: "ready", sale: snap.data() as PublicSale } : { kind: "missing" }),
        () => setState({ kind: "error" }),
      ),
    [saleId],
  );

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const t = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(t);
    };
  }, []);

  if (state.kind === "loading") return <LoadingState className="flex-1 justify-center">Cargando cobro…</LoadingState>;
  if (state.kind === "missing") return <Centered>Este cobro no existe. Pide a quien te cobra un QR nuevo.</Centered>;
  if (state.kind === "error") return <Centered>No pudimos cargar el cobro. Revisa tu conexión y recarga la página.</Centered>;

  const { sale } = state;
  const expiresAt = sale.expiresAt.toMillis();
  const status = now === null ? sale.status : effectiveSaleStatus(sale.status, expiresAt, now);
  const paid = status === "PAID";
  // Announced once per state change. The countdown stays outside any live region:
  // inside one, screen readers would read it every second (WCAG 4.1.3 / 2.2.2).
  const announcement = paid
    ? "Pago recibido."
    : status === "EXPIRED"
      ? "Este cobro venció."
      : status === "AMOUNT_MISMATCH"
        ? "El monto pagado no coincide."
        : "";

  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center gap-6 px-4 py-8 text-center sm:px-6">
      {seller && !paid ? (
        <Link href="/panel" className="inline-flex min-h-11 items-center self-start text-sm font-medium underline underline-offset-4">
          ← Volver al panel
        </Link>
      ) : null}
      <Logo />
      <div className="flex flex-col items-center gap-2">
        <h1 className="text-lg font-normal tracking-normal text-muted-foreground">{sale.concept}</h1>
        <Money amount={sale.amount} size="xl" />
      </div>

      <p role="status" className="sr-only">
        {announcement}
      </p>

      <div className="flex flex-col items-center gap-4">
        <SaleStatusPill status={status} className={cn("text-base", paid && "cq-pop")} />

        {paid ? (
          <>
            <div className="cq-stamp flex flex-col items-center gap-3 rounded-xl border-2 border-paid bg-sheet px-8 py-10 shadow-sheet sm:px-12 sm:py-12">
              <PaidMark />
              <p className="text-2xl font-bold">Pago recibido</p>
              <p>
                {sale.mode === "RESTAURANT" && sale.invoiceLinkToken ? "Gracias." : "Gracias. Ya puedes cerrar esta página."}
              </p>
              {seller ? (
                <div className="mt-3 flex flex-wrap justify-center gap-3">
                  <Link href="/panel" className={cn(buttonVariants({ size: "lg" }))}>
                    Volver al panel
                  </Link>
                  <Link
                    href={sale.mode === "RESTAURANT" ? "/panel/mesa" : "/panel/ventas/nueva"}
                    className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
                  >
                    Nuevo cobro
                  </Link>
                </div>
              ) : null}
            </div>
            {/* Modo B: the customer asks for their CFDI after paying (no ticket, no portal). */}
            {sale.mode === "RESTAURANT" && sale.invoiceLinkToken ? <InvoiceRequestLink token={sale.invoiceLinkToken} /> : null}
          </>
        ) : status === "EXPIRED" ? (
          <div className="cq-rise flex flex-col items-center rounded-2xl bg-sheet shadow-sheet px-8 py-10">
            <CalendarX aria-hidden className="mb-3 size-10 text-muted-foreground" />
            <p className="text-xl font-semibold">Este cobro venció</p>
            <p className="mt-1 text-muted-foreground">Pide a quien te cobra que genere uno nuevo.</p>
          </div>
        ) : status === "AMOUNT_MISMATCH" ? (
          <div className="cq-rise flex flex-col items-center rounded-xl border-2 border-alert bg-sheet px-8 py-10">
            <TriangleAlert aria-hidden className="mb-3 size-10 text-alert" />
            <p className="text-xl font-semibold">El monto pagado no coincide</p>
            <p className="mt-1 text-muted-foreground">Avísale a quien te cobra para que lo revise.</p>
          </div>
        ) : (
          <>
            <QrPanel
              value={sale.qrString}
              size={300}
              caption="Abre la app de tu banco, entra a CoDi o “Cobrar y pagar con QR” y escanea este código."
            />
            {now !== null ? (
              <div className="flex items-center gap-3">
                <CountdownRing remainingMs={expiresAt - now} totalMs={SALE_EXPIRATION_SECONDS * 1000} />
                <p role="timer" className="text-muted-foreground">
                  Vence en <span className="font-semibold text-ink tabular-nums">{formatCountdown(expiresAt - now)}</span>
                </p>
              </div>
            ) : null}
            {/* Only the signed-in seller: the paying customer never sees it. */}
            {seller ? <VerifyPaymentButton saleId={saleId} className="justify-center" /> : null}
          </>
        )}
      </div>

      <p className="mt-auto pt-6 text-sm text-muted-foreground">
        Cobro generado con <Link href="/" className="underline underline-offset-4">Cuádralo</Link> y CoDi.
      </p>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="mx-auto max-w-md px-6 py-24 text-center text-muted-foreground">
      {children}
    </p>
  );
}
