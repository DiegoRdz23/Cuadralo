import { Button } from "@/components/ui/button";

// Placeholder landing (H1). H2 replaces it with the real design.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-8 px-6 py-16">
      <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">
        Hackatón México 2026
      </p>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Cuádralo</h1>
      <p className="text-lg text-muted-foreground">
        Cobra con CoDi y amarra cada pago con su factura. Cada venta nace con su propio cobro; cuando
        tu cliente paga desde su banco, la venta se marca como pagada en vivo y se timbra el CFDI.
      </p>
      <ol className="grid gap-3 text-base sm:grid-cols-3">
        <li className="rounded-lg border p-4">
          <span className="block text-sm text-muted-foreground">1</span>Creas la venta
        </li>
        <li className="rounded-lg border p-4">
          <span className="block text-sm text-muted-foreground">2</span>Tu cliente paga con CoDi
        </li>
        <li className="rounded-lg border p-4">
          <span className="block text-sm text-muted-foreground">3</span>Se cuadra y se factura solo
        </li>
      </ol>
      <div>
        <Button size="lg" disabled>
          Demo en construcción
        </Button>
      </div>
    </main>
  );
}
