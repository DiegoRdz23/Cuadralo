import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/cuadralo/logo";
import { Money } from "@/components/cuadralo/money";
import { getInvoiceRequestState, type RequestState } from "@/lib/invoice-requests";
import { InvoiceDownloads } from "./invoice-downloads";
import { InvoiceRequestForm } from "./invoice-request-form";

export const metadata = { title: "Pide tu factura · Cuádralo", robots: { index: false } };

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div role="status" className="flex flex-col items-center gap-2 rounded-xl border bg-sheet px-6 py-10 text-center">
      <p className="text-xl font-semibold">{title}</p>
      <p className="text-muted-foreground">{children}</p>
    </div>
  );
}

function Summary({ concept, amount }: { concept: string; amount: number }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <p className="text-muted-foreground">{concept}</p>
      <Money amount={amount} size="lg" />
      <p className="text-sm font-medium text-paid-ink">Pagado con CoDi</p>
    </div>
  );
}

async function FacturaForToken({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let state: RequestState;
  try {
    state = await getInvoiceRequestState(token);
  } catch (e) {
    console.error("GET /factura failed", { name: e instanceof Error ? e.name : "unknown" });
    return <Message title="No pudimos abrir tu factura">Revisa tu conexión y recarga la página en un momento.</Message>;
  }

  switch (state.kind) {
    case "NOT_FOUND":
      return (
        <Message title="Este enlace de factura no existe">
          Revisa que lo hayas copiado completo o pide al negocio un enlace nuevo.
        </Message>
      );
    case "EXPIRED":
      return (
        <>
          <Summary concept={state.sale.concept} amount={state.sale.amount} />
          <Message title="Este enlace venció">El enlace para pedir factura dura 24 horas. Pide tu factura directamente al negocio.</Message>
        </>
      );
    case "DONE":
      return (
        <>
          <Summary concept={state.sale.concept} amount={state.sale.amount} />
          {state.sale.invoiceStatus === "ISSUED" ? (
            <div role="status" className="flex flex-col items-center gap-3 rounded-xl border-2 border-paid bg-paid/10 px-6 py-10 text-center">
              <CircleCheck aria-hidden className="size-14 text-paid-ink" />
              <p className="text-2xl font-bold">Factura enviada</p>
              <p className="text-muted-foreground">Te la mandamos al correo que escribiste.</p>
              {state.canDownload ? <InvoiceDownloads token={token} /> : null}
            </div>
          ) : (
            <Message title="Tu factura se está timbrando">Te llegará por correo en unos minutos. Puedes volver a abrir este enlace para descargarla.</Message>
          )}
        </>
      );
    case "OPEN":
      return (
        <>
          <Summary concept={state.sale.concept} amount={state.sale.amount} />
          <InvoiceRequestForm token={token} previousError={state.retry ? (state.sale.invoiceError ?? "No pudimos timbrar con esos datos.") : undefined} />
        </>
      );
  }
}

// H7 · Modo B: public, authorized only by the one-use token shown on /cobro after paying.
export default function FacturaPage({ params }: PageProps<"/factura/[token]">) {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-6 py-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <Logo />
        <h1 className="text-[31px] font-bold">Pide tu factura</h1>
      </div>
      <Suspense fallback={<p role="status" className="py-16 text-center text-muted-foreground">Cargando…</p>}>
        <FacturaForToken params={params} />
      </Suspense>
      <p className="mt-auto pt-6 text-center text-sm text-muted-foreground">
        Factura generada con <Link href="/" className="underline underline-offset-4">Cuádralo</Link>. Tus datos fiscales solo se usan para
        timbrar esta factura.
      </p>
    </main>
  );
}
