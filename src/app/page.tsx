import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LedgerPreview } from "@/components/cuadralo/ledger-preview";
import { Logo } from "@/components/cuadralo/logo";

const steps = [
  {
    title: "Registras la venta",
    body: "Concepto, monto y los datos fiscales de tu cliente. Cuádralo genera un cobro CoDi solo para esa venta.",
  },
  {
    title: "Tu cliente escanea y paga",
    body: "Desde la app de su banco. El pago viaja con la referencia de su venta, no como una transferencia suelta.",
  },
  {
    title: "La venta queda cuadrada",
    body: "Se marca como pagada en tu panel al instante y la factura se timbra y se envía por correo.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Logo tagline />
        <Button asChild variant="ghost">
          <Link href="/panel">Entrar al panel</Link>
        </Button>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-6 pt-8 pb-20 lg:grid-cols-[1fr_1.1fr] lg:pt-16">
          <div className="max-w-xl">
            <h1 className="text-[39px] leading-[1.05] font-extrabold sm:text-[61px]">
              Cobra con CoDi. La venta se cuadra sola.
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
              Cuádralo crea un cobro por cada venta. Cuando tu cliente paga desde su banco, la venta se marca como
              pagada y su factura sale timbrada, sin cruzar transferencias a mano al final del mes.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/panel">Ver el panel</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/ayuda/codi">Cómo pagar con CoDi</Link>
              </Button>
            </div>
          </div>
          <LedgerPreview />
        </section>

        <section className="border-y border-grid bg-sheet">
          <div className="mx-auto w-full max-w-6xl px-6 py-16">
            <h2 className="text-[31px] font-bold">Cómo funciona</h2>
            <ol className="mt-8 grid gap-8 md:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span
                    aria-hidden
                    className="grid size-9 shrink-0 place-items-center rounded-md border-2 border-ink text-base font-extrabold"
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold">{s.title}</h3>
                    <p className="mt-1 leading-relaxed text-muted-foreground">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto grid w-full max-w-6xl gap-6 px-6 py-16 md:grid-cols-2">
          <div>
            <h2 className="text-[25px] font-bold">Para quien vende sin contador</h2>
            <p className="mt-2 max-w-prose leading-relaxed text-muted-foreground">
              Las apps de conciliación adivinan qué depósito corresponde a qué factura. Aquí no hay que adivinar: cada
              pago trae desde el origen la referencia de la venta que lo generó.
            </p>
          </div>
          <div>
            <h2 className="text-[25px] font-bold">¿Vendes en mesa?</h2>
            <p className="mt-2 max-w-prose leading-relaxed text-muted-foreground">
              Tu cliente paga con el QR de su cuenta y, si quiere factura, la pide desde su celular con su RFC. Sin
              ticket, portal ni folios.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-grid">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-6 text-sm text-muted-foreground">
          <p>Proyecto para Hackatón México 2026. Los cobros se generan con CoDi a través del API de pey.</p>
          <div className="flex flex-wrap gap-x-6">
            <Link href="/ayuda/codi" className="inline-flex min-h-11 items-center font-medium text-ink underline underline-offset-4">
              ¿Cómo pago con CoDi?
            </Link>
            <Link href="/privacidad" className="inline-flex min-h-11 items-center font-medium text-ink underline underline-offset-4">
              Aviso de privacidad
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
