import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, CircleAlert, Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/cuadralo/logo";

export const metadata: Metadata = {
  title: "Cómo pagar con CoDi · Cuádralo",
  description: "Guía corta para pagar un cobro CoDi con código QR desde la app de tu banco.",
};

// Every user-facing claim here comes from the sources listed at the bottom
// (Banxico, Banamex, BBVA, Expansión). Bank menu names change: keep them as examples.

const activateSteps = [
  {
    title: "Abre la app de tu banco",
    body: "La misma que usas para transferir. No necesitas instalar otra app.",
  },
  {
    title: "Busca la opción de CoDi",
    body: "Según el banco se llama “CoDi”, “Cobro Digital” u “Operaciones con QR”.",
  },
  {
    title: "Regístrate una sola vez",
    body: "Tu banco puede pedirte tu celular registrado, una cuenta de débito y tu token o clave de seguridad.",
  },
];

const paySteps = [
  {
    title: "Entra a CoDi en tu app",
    body: "Elige la opción para pagar o enviar dinero con QR. Se abre la cámara.",
  },
  {
    title: "Escanea el código QR",
    body: "El monto y el concepto vienen dentro del QR: no tienes que escribirlos.",
  },
  {
    title: "Revisa los datos",
    body: "Confirma que el monto y el concepto sean los mismos que ves en la pantalla de cobro.",
  },
  {
    title: "Confirma el pago",
    body: "Autoriza con tu token, NIP o huella. Tu banco te avisa el resultado y el negocio lo ve en segundos.",
  },
];

const banks = [
  { bank: "BBVA", path: "“Operaciones con QR” o “Pagar con CoDi”", confirm: "NIP o biometría" },
  { bank: "Banamex", path: "Ícono de CoDi en la parte de abajo, luego “Enviar dinero”", confirm: "NetKey" },
  { bank: "Santander", path: "Menú lateral, “Cobro Digital (CoDi)”, luego “Hacer un pago”", confirm: "SuperToken" },
  { bank: "HSBC", path: "“Transferir y pagar”, luego CoDi", confirm: "Token Móvil o biometría" },
];

const faqs = [
  {
    q: "¿Me cobran comisión?",
    a: "No. Banco de México indica que las operaciones con CoDi no generan comisiones adicionales.",
  },
  {
    q: "¿Funciona en fin de semana?",
    a: "Sí. CoDi opera todos los días, a cualquier hora, y la operación se hace en cuestión de segundos.",
  },
  {
    q: "¿Mi banco tiene CoDi?",
    a: "La mayoría de los bancos grandes lo tienen. Banco de México publica qué instituciones participan.",
    link: { href: "https://www.banxico.org.mx/sistemas-de-pago/codi-cobro-digital-banco-me.html", label: "Ver la lista en Banxico" },
  },
  {
    q: "¿Hay un monto máximo?",
    a: "Depende de tu banco. Por ejemplo, Banamex informa un máximo por operación que actualiza cada año.",
  },
  {
    q: "¿Puedo cancelar un pago?",
    a: "No. CoDi no tiene contracargos porque tú autorizas cada pago. Si hay un error, habla con el negocio.",
  },
];

function StepList({ steps, start = 1 }: { steps: { title: string; body: string }[]; start?: number }) {
  return (
    <ol className="mt-6 grid gap-5">
      {steps.map((s, i) => (
        <li key={s.title} className="flex gap-4">
          <span
            aria-hidden
            className="grid size-9 shrink-0 place-items-center rounded-md border-2 border-ink bg-sheet text-base font-extrabold"
          >
            {start + i}
          </span>
          <div>
            <h3 className="text-lg font-semibold">{s.title}</h3>
            <p className="mt-1 leading-relaxed text-muted-foreground">{s.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function AyudaCodiPage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-6 py-5">
        <Link
          href="/"
          className="-m-2 inline-flex min-h-11 items-center rounded-md p-2 outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          <Logo />
          <span className="sr-only">, ir al inicio</span>
        </Link>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-6 pb-16">
        <h1 className="text-[39px] leading-[1.05] font-extrabold sm:text-[49px]">Cómo pagar con CoDi</h1>
        <p className="mt-4 max-w-prose text-lg leading-relaxed text-muted-foreground">
          Pagas desde la app de tu banco escaneando un código QR. No cuesta y funciona a cualquier hora.
        </p>

        <section aria-labelledby="activar" className="mt-12">
          <h2 id="activar" className="text-[25px] font-bold">
            Antes de tu primer pago: activa CoDi
          </h2>
          <p className="mt-2 max-w-prose leading-relaxed text-muted-foreground">
            Solo se hace una vez. La activación depende de tu banco y no siempre es inmediata, así que hazlo antes de
            llegar a pagar.
          </p>
          <StepList steps={activateSteps} />
        </section>

        <section aria-labelledby="pagar" className="mt-12">
          <h2 id="pagar" className="text-[25px] font-bold">
            Paga el código QR
          </h2>
          <div className="grid-paper mt-4 rounded-xl border p-5 sm:p-6">
            <StepList steps={paySteps} />
          </div>
        </section>

        <section aria-label="Antes de confirmar" className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-l-4 border-l-pending bg-sheet p-5">
            <p className="flex items-center gap-2 font-semibold">
              <Repeat aria-hidden className="size-5 shrink-0 text-pending-ink" />
              Paga una sola vez
            </p>
            <p className="mt-2 leading-relaxed text-muted-foreground">
              El mismo QR puede recibir más de un pago mientras no venza. Si no ves la confirmación, revisa tus
              movimientos o pregunta en caja antes de volver a pagar.
            </p>
          </div>
          <div className="rounded-lg border border-l-4 border-l-paid bg-sheet p-5">
            <p className="flex items-center gap-2 font-semibold">
              <BadgeCheck aria-hidden className="size-5 shrink-0 text-paid-ink" />
              Así sabes que quedó
            </p>
            <p className="mt-2 leading-relaxed text-muted-foreground">
              Tu banco te avisa el resultado y la pantalla de cobro cambia a “Pagado” sin que nadie la toque.
            </p>
          </div>
        </section>

        <section aria-labelledby="bancos" className="mt-12">
          <h2 id="bancos" className="text-[25px] font-bold">
            Dónde está CoDi en algunas apps
          </h2>
          <p className="mt-2 max-w-prose leading-relaxed text-muted-foreground">
            Los menús cambian con cada versión de la app. Si no lo encuentras, busca “CoDi” dentro de tu app o pregunta
            a tu banco.
          </p>
          <ul className="mt-4 divide-y divide-grid rounded-xl bg-sheet shadow-sheet">
            {banks.map((b) => (
              <li key={b.bank} className="grid gap-1 px-5 py-4 sm:grid-cols-[7rem_1fr_11rem] sm:gap-4">
                <p className="font-semibold">{b.bank}</p>
                <p>
                  <span className="text-sm text-muted-foreground sm:sr-only">Dónde está: </span>
                  {b.path}
                </p>
                <p>
                  <span className="text-sm text-muted-foreground">Confirmas con </span>
                  {b.confirm}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="preguntas" className="mt-12">
          <h2 id="preguntas" className="text-[25px] font-bold">
            Preguntas frecuentes
          </h2>
          <dl className="mt-4 divide-y divide-grid rounded-xl bg-sheet shadow-sheet">
            {faqs.map((f) => (
              <div key={f.q} className="px-5 py-4">
                <dt className="font-semibold">{f.q}</dt>
                <dd className="mt-1 leading-relaxed text-muted-foreground">
                  {f.a}{" "}
                  {f.link ? (
                    <a
                      href={f.link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-sm font-medium text-ink underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                    >
                      {f.link.label}
                      <span className="sr-only"> (se abre en otra pestaña)</span>
                    </a>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <aside className="mt-8 flex gap-3 rounded-xl bg-sheet shadow-sheet p-5">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-ink" />
          <p className="leading-relaxed">
            ¿Tu app no te deja pagar? Lo más común es que CoDi aún no esté activo en tu cuenta. Pide al negocio otra forma
            de pago y activa CoDi para la próxima.
          </p>
        </aside>

        <div className="mt-10">
          <Button asChild variant="outline">
            <Link href="/">Volver al inicio</Link>
          </Button>
        </div>
      </main>

      <footer className="border-t border-grid">
        <div className="mx-auto w-full max-w-3xl px-6 py-6 text-sm text-muted-foreground">
          <h2 className="font-semibold text-ink">Fuentes</h2>
          <ul className="mt-2 grid gap-1.5">
            <li>
              Banco de México. (s. f.). <cite>CoDi® Cobro Digital</cite>.{" "}
              <a className="break-all underline underline-offset-2" href="https://www.banxico.org.mx/sistemas-de-pago/codi-cobro-digital-banco-me.html">
                banxico.org.mx/sistemas-de-pago/codi-cobro-digital-banco-me.html
              </a>
            </li>
            <li>
              Banamex. (s. f.). <cite>Cobro Digital (CoDi®)</cite>. Centro de ayuda.{" "}
              <a className="break-all underline underline-offset-2" href="https://www.banamex.com/centro-de-ayuda/servicios-digitales/app-banamex/cobro-digital">
                banamex.com/centro-de-ayuda/servicios-digitales/app-banamex/cobro-digital
              </a>
            </li>
            <li>
              BBVA México. (2026). <cite>¿Cómo pagar con CoDi?</cite>{" "}
              <a className="break-all underline underline-offset-2" href="https://www.bbva.mx/educacion-financiera/banca-digital/productos-digitales/-como-pagar-con-codi.html">
                bbva.mx/educacion-financiera/banca-digital/productos-digitales/-como-pagar-con-codi.html
              </a>
            </li>
            <li>
              Expansión. (2026, 23 de septiembre). <cite>Cómo pagar con CoDi en gasolineras y casetas sin comisión</cite>.{" "}
              <a className="break-all underline underline-offset-2" href="https://expansion.mx/finanzas-personales/2026/09/23/como-pagar-con-codi-gasolineras-casetas-sin-comision">
                expansion.mx/finanzas-personales/2026/09/23/como-pagar-con-codi-gasolineras-casetas-sin-comision
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  );
}
