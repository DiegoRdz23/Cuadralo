import type { InvoiceStatus, SaleStatus } from "@/lib/sales/types";
import { cn } from "@/lib/utils";
import { Money } from "./money";
import { InvoiceStatusPill, SaleStatusPill } from "./status-pill";

export interface SaleRowData {
  id: string;
  concept: string;
  numRef: string;
  amount: number;
  status: SaleStatus;
  invoice: InvoiceStatus;
  time: string;
}

/** One ledger line. `highlight` briefly marks a row that just changed state. */
export function SaleRow({ sale, highlight = false }: { sale: SaleRowData; highlight?: boolean }) {
  return (
    <li
      className={cn(
        "grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 border-b border-grid px-4 py-3 last:border-b-0 @xl:grid-cols-[minmax(0,1fr)_auto_8.5rem_9.5rem]",
        "transition-colors duration-[var(--duration-pay)] motion-reduce:transition-none",
        highlight && "bg-paid/15",
      )}
    >
      <div className="min-w-0">
        <p className="truncate font-medium">{sale.concept}</p>
        <p className="text-sm text-muted-foreground">
          Ref. {sale.numRef}, {sale.time}
        </p>
      </div>
      <Money amount={sale.amount} className="text-right" />
      <div className="col-span-2 flex flex-wrap items-center gap-3 @xl:col-span-1">
        <SaleStatusPill status={sale.status} />
      </div>
      <InvoiceStatusPill status={sale.invoice} className="col-span-2 @xl:col-span-1" />
    </li>
  );
}
