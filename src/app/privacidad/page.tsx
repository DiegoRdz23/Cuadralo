import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/cuadralo/logo";
import { PRIVACY_CONTACT_EMAILS, PRIVACY_UPDATED_AT } from "@/lib/privacy";

export const metadata: Metadata = {
  title: "Aviso de privacidad · Cuádralo",
  description: "Qué datos personales trata Cuádralo, para qué, con quién los compartimos y cómo ejercer tus derechos.",
};

// Contents follow LFPDPPP (DOF 20/03/2025) art. 15 and Hackatón México 2026 rule 16 / pey API terms clause 9.
// Every data item listed here must match what the code actually stores (src/lib/sales, src/lib/invoices,
// src/lib/invoice-requests). Update PRIVACY_UPDATED_AT when this text changes.

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-3">
      <h2 id={id} className="text-xl font-semibold text-ink">
        {title}
      </h2>
      <div className="grid gap-3 leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

const contact = (
  <>
    {PRIVACY_CONTACT_EMAILS.map((email, i) => (
      <span key={email}>
        {i > 0 ? " o " : null}
        <a className="font-medium break-all text-ink underline underline-offset-4" href={`mailto:${email}`}>
          {email}
        </a>
      </span>
    ))}
  </>
);

export default function PrivacyPage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-6 py-5">
        <Link href="/" className="rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring">
          <Logo tagline />
        </Link>
      </header>

      <main className="mx-auto grid w-full max-w-3xl flex-1 gap-10 px-6 pt-4 pb-16">
        <div className="grid gap-2">
          <h1 className="text-[31px] font-bold sm:text-[39px]">Aviso de privacidad</h1>
          <p className="text-muted-foreground">Última actualización: {PRIVACY_UPDATED_AT}</p>
          <p className="max-w-prose leading-relaxed text-muted-foreground">
            Cuádralo es un proyecto para el Hackatón México 2026. Aquí te contamos qué datos personales usamos, para
            qué y cómo puedes pedirnos que los corrijamos o los borremos.
          </p>
        </div>

        <Section id="responsable" title="Quién es responsable de tus datos">
          <p>
            El equipo de Cuádralo, formado por Diego Rodriguez Alvarez y Luis Carlos Silvestre Villa Guzman, con
            domicilio en Monterrey, Nuevo León, México. Para cualquier tema de privacidad escríbenos a {contact}.
          </p>
        </Section>

        <Section id="datos" title="Qué datos usamos">
          <ul className="grid list-disc gap-2 pl-5">
            <li>
              <strong className="text-ink">Si creas una cuenta:</strong> tu correo y tu contraseña. La contraseña la
              guarda Firebase Authentication de forma protegida; nosotros no podemos verla.
            </li>
            <li>
              <strong className="text-ink">Por cada venta:</strong> el concepto, el monto, la fecha, si ya se pagó y
              las referencias del pago que nos manda pey (número de referencia e identificador de la transacción). No
              guardamos la CLABE, el banco, el tipo de cuenta ni la clave de rastreo de quien paga.
            </li>
            <li>
              <strong className="text-ink">Si pides factura:</strong> tu nombre o razón social, RFC, régimen fiscal,
              código postal, uso de CFDI y el correo donde quieres recibirla. Pedir factura es opcional.
            </li>
          </ul>
          <p>No pedimos ni guardamos datos personales sensibles.</p>
        </Section>

        <Section id="finalidades" title="Para qué los usamos">
          <ul className="grid list-disc gap-2 pl-5">
            <li>Crear tu cuenta y dejarte entrar a tu panel.</li>
            <li>Generar el cobro CoDi de cada venta y saber si ya se pagó.</li>
            <li>Timbrar tu factura, enviártela por correo y dejarte descargarla.</li>
            <li>Mostrarle al negocio el historial de sus ventas.</li>
          </ul>
          <p>No usamos tus datos para publicidad y no los vendemos.</p>
        </Section>

        <Section id="encargados" title="Con quién los compartimos">
          <p>Solo con los servicios que necesitamos para que Cuádralo funcione, y solo para lo que se indica:</p>
          <ul className="grid list-disc gap-2 pl-5">
            <li>
              <strong className="text-ink">pey:</strong> genera el cobro CoDi y nos avisa cuando se paga. Actúa como
              encargado de los datos de quien paga. pey solo procesa el cobro y no es parte de la compra entre el
              negocio y su cliente.
            </li>
            <li>
              <strong className="text-ink">Facturapi:</strong> timbra la factura y la envía por correo. En este
              proyecto funciona en modo de prueba, así que la factura no se envía al SAT.
            </li>
            <li>
              <strong className="text-ink">Google Firebase:</strong> guarda las cuentas y la base de datos de ventas.
            </li>
            <li>
              <strong className="text-ink">Vercel:</strong> aloja la aplicación.
            </li>
          </ul>
          <p>Fuera de ellos, solo compartiríamos tus datos si una autoridad competente nos lo pide conforme a la ley.</p>
        </Section>

        <Section id="arco" title="Tus derechos">
          <p>
            Puedes pedirnos ver tus datos, corregirlos, borrarlos u oponerte a que los usemos (derechos ARCO), y
            también limitar su uso o retirar tu consentimiento. Escríbenos a {contact} con tu nombre, lo que pides y
            un dato para encontrar tu información, como el correo de tu cuenta o el concepto y la fecha de tu compra.
            Te respondemos a ese mismo correo dentro de los plazos de la ley.
          </p>
          <p>
            Si crees que no atendimos bien tu solicitud, puedes acudir a la Secretaría Anticorrupción y Buen Gobierno,
            la autoridad de protección de datos personales en México.
          </p>
        </Section>

        <Section id="conservacion" title="Cuánto tiempo los guardamos">
          <p>
            El enlace para pedir factura dura 24 horas y la factura se puede descargar durante 30 días. Guardamos los
            datos mientras el proyecto siga en línea para el Hackatón México 2026; al terminar, los borramos.
          </p>
        </Section>

        <Section id="pruebas" title="Datos de prueba">
          <p>
            En la demo, en los videos y en el repositorio usamos solo datos ficticios o nuestros. Si pruebas Cuádralo,
            te pedimos hacer lo mismo y no capturar datos reales de otras personas.
          </p>
        </Section>

        <Section id="cambios" title="Cambios a este aviso">
          <p>Si cambiamos este aviso, publicamos la nueva versión en esta misma página con su fecha.</p>
        </Section>

        <div>
          <Button asChild variant="outline">
            <Link href="/">Volver al inicio</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
