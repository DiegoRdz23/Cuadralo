"use client";

import { doc, onSnapshot, type Timestamp } from "firebase/firestore";
import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/cuadralo/logo";
import { Money } from "@/components/cuadralo/money";
import { QrPanel } from "@/components/cuadralo/qr-panel";
import { SaleStatusPill } from "@/components/cuadralo/status-pill";
import { VerifyPaymentButton } from "@/components/cuadralo/verify-payment-button";
import { buttonVariants } from "@/components/ui/button";
import { clientDb } from "@/lib/firebase/client";
import { useAuthUser } from "@/lib/firebase/use-auth";
import { cn } from "@/lib/utils";
import { formatCountdown } from "@/lib/sales/countdown";
import { effectiveSaleStatus, type SaleMode, type SaleStatus } from "@/lib/sales/types";

interface PublicSale {
  status: SaleStatus;
  amount: number;
  concept: string;
  qrString: string;
  mode: SaleMode;
  expiresAt: Timestamp;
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

  if (state.kind === "loading") return <Centered>Cargando cobro…</Centered>;
  if (state.kind === "missing") return <Centered>Este cobro no existe. Pide a quien te cobra un QR nuevo.</Centered>;
  if (state.kind === "error") return <Centered>No pudimos cargar el cobro. Revisa tu conexión y recarga la página.</Centered>;

  const { sale } = state;
  const expiresAt = sale.expiresAt.toMillis();
  const status = now === null ? sale.status : effectiveSaleStatus(sale.status, expiresAt, now);
  const paid = status === "PAID";

  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center gap-6 px-6 py-8 text-center">
      {seller && !paid ? (
        <Link href="/panel" className="self-start text-sm font-medium underline underline-offset-4">
          ← Volver al panel
        </Link>
      ) : null}
      <Logo />
      <div className="flex flex-col items-center gap-2">
        <p className="text-lg text-muted-foreground">{sale.concept}</p>
        <Money amount={sale.amount} size="xl" />
      </div>

      <div aria-live="polite" className="flex flex-col items-center gap-4">
        <SaleStatusPill status={status} className="text-base" />

        {paid ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-paid bg-paid/10 px-10 py-12 animate-in fade-in zoom-in-95 duration-500 motion-reduce:animate-none">
            <CircleCheck aria-hidden className="size-20 text-paid-ink" />
            <p className="text-2xl font-bold">Pago recibido</p>
            <p className="text-muted-foreground">Gracias. Ya puedes cerrar esta página.</p>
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
        ) : status === "EXPIRED" ? (
          <>
            <div className="rounded-xl border bg-sheet px-8 py-10">
              <p className="text-xl font-semibold">Este cobro venció</p>
              <p className="mt-1 text-muted-foreground">Pide a quien te cobra que genere uno nuevo.</p>
            </div>
            {/* A payment made before the deadline may still be on its way: let the seller check once. */}
            {seller ? <VerifyPaymentButton saleId={saleId} className="justify-center" /> : null}
          </>
        ) : status === "AMOUNT_MISMATCH" ? (
          <div className="rounded-xl border border-alert bg-sheet px-8 py-10">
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
              <p className="text-muted-foreground">
                Vence en <span className="font-semibold text-ink">{formatCountdown(expiresAt - now)}</span>
              </p>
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
