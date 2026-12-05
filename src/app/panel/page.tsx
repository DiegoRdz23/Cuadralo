import Link from "next/link";
import { Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/cuadralo/empty-state";
import { KpiCard } from "@/components/cuadralo/kpi-card";

// H5 replaces the zeros with live Firestore data (onSnapshot).
export default function PanelPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[31px] font-bold">Ventas de hoy</h1>
          <p className="text-muted-foreground">Se actualizan solas cuando tus clientes pagan.</p>
        </div>
        <Button asChild>
          <Link href="/panel/ventas/nueva">Nueva venta</Link>
        </Button>
      </div>

      <section aria-label="Resumen del día" className="grid gap-3 sm:grid-cols-3">
        <KpiCard label="Cobrado" amount={0} count={0} tone="paid" />
        <KpiCard label="Pendiente" amount={0} count={0} tone="pending" />
        <KpiCard label="Vencido" amount={0} count={0} tone="expired" />
      </section>

      <EmptyState
        icon={Receipt}
        title="Aún no hay ventas hoy"
        description="Registra una venta para generar su cobro CoDi. Cuando tu cliente pague, aparecerá aquí como pagada."
      />
    </div>
  );
}
