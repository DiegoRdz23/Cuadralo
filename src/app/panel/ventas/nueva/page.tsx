import { QrCode } from "lucide-react";
import { EmptyState } from "@/components/cuadralo/empty-state";

// H3: concept, amount and customer tax data → POST /api/sales → /cobro/[id].
export default function NewSalePage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[31px] font-bold">Nueva venta</h1>
      <EmptyState
        icon={QrCode}
        title="El formulario de cobro llega en la siguiente versión"
        description="Aquí capturarás concepto, monto y datos fiscales del cliente para generar su cobro CoDi."
      />
    </div>
  );
}
