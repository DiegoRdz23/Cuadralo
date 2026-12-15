import { TableSaleForm } from "./table-sale-form";
import { ChargeLockedNotice } from "@/components/cuadralo/charge-locked-notice";

export const metadata = { title: "Cobro en mesa · Cuádralo" };

const steps = [
  "Escribe la mesa y el total: se genera un QR de CoDi solo para esa cuenta.",
  "Tu cliente lo escanea con la app de su banco y paga. Aquí lo ves como «Pagada» al instante.",
  "En la pantalla de pago aparece «Pide tu factura»: tu cliente captura su RFC en su celular y le llega el CFDI.",
];

// H7 · Modo B: no tax data up front; the customer requests the invoice after paying.
export default function TablePage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[31px] font-bold">Cobro en mesa</h1>
        <p className="text-muted-foreground">Cobra la cuenta con CoDi. La factura la pide tu cliente después, sin ticket ni portal.</p>
      </div>
      <ChargeLockedNotice />
      <TableSaleForm />
      <section aria-labelledby="how" className="max-w-xl rounded-2xl bg-sheet shadow-sheet p-5">
        <h2 id="how" className="text-lg font-semibold">
          Cómo funciona
        </h2>
        <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-muted-foreground">
          {steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>
    </div>
  );
}
