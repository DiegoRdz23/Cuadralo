import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LivePanel } from "./live-panel";
import { ChargeLockedNotice } from "@/components/cuadralo/charge-locked-notice";

export default function PanelPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[31px] font-bold">Tus ventas</h1>
          <p className="text-muted-foreground">Se actualizan solas cuando tus clientes pagan. Elige un día, una semana o un mes para ver su resumen.</p>
        </div>
        <Button asChild>
          <Link href="/panel/ventas/nueva">Nueva venta</Link>
        </Button>
      </div>

      <ChargeLockedNotice />
      <LivePanel />
    </div>
  );
}
