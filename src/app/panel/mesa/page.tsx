import { Utensils } from "lucide-react";
import { EmptyState } from "@/components/cuadralo/empty-state";

// H7: concept + amount → QR for the table; the customer requests the invoice later.
export default function TablePage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[31px] font-bold">Cobro en mesa</h1>
      <EmptyState
        icon={Utensils}
        title="El cobro en mesa llega en una versión próxima"
        description="Generarás un QR por cuenta y tu cliente pedirá su factura desde su celular después de pagar."
      />
    </div>
  );
}
