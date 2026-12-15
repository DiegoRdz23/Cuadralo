import { NewSaleForm } from "./new-sale-form";
import { ChargeLockedNotice } from "@/components/cuadralo/charge-locked-notice";

export const metadata = { title: "Nueva venta · Cuádralo" };

export default function NewSalePage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[31px] font-bold">Nueva venta</h1>
        <p className="text-muted-foreground">Al cobrar se genera un QR de CoDi solo para esta venta.</p>
      </div>
      <ChargeLockedNotice />
      <NewSaleForm />
    </div>
  );
}
