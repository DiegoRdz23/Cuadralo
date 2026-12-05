import { CalendarX, CircleCheck, Clock, FileCheck, FileClock, FileMinus, FileX, TriangleAlert } from "lucide-react";
import type { InvoiceStatus, SaleStatus } from "@/lib/sales/types";
import { invoiceStatusLabel, saleStatusLabel } from "@/lib/sales/labels";
import { cn } from "@/lib/utils";

const base =
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold whitespace-nowrap transition-colors duration-[var(--duration-pay)] motion-reduce:transition-none [&_svg]:size-4";

const saleStyles: Record<SaleStatus, { cls: string; Icon: typeof Clock }> = {
  PENDING: { cls: "bg-pending text-ink", Icon: Clock },
  PAID: { cls: "bg-paid text-ink", Icon: CircleCheck },
  EXPIRED: { cls: "bg-muted text-ink", Icon: CalendarX },
  AMOUNT_MISMATCH: { cls: "bg-alert text-white", Icon: TriangleAlert },
};

const invoiceStyles: Record<InvoiceStatus, { cls: string; Icon: typeof Clock }> = {
  NOT_REQUESTED: { cls: "text-muted-foreground", Icon: FileMinus },
  PENDING: { cls: "text-pending-ink", Icon: FileClock },
  ISSUED: { cls: "text-paid-ink", Icon: FileCheck },
  FAILED: { cls: "text-alert", Icon: FileX },
};

/** Sale payment state: color + icon + text, never color alone. */
export function SaleStatusPill({ status, className }: { status: SaleStatus; className?: string }) {
  const { cls, Icon } = saleStyles[status];
  return (
    <span data-status={status} className={cn(base, cls, className)}>
      <Icon aria-hidden />
      {saleStatusLabel[status]}
    </span>
  );
}

/** Invoice state: quieter than the payment pill (text + icon only). */
export function InvoiceStatusPill({ status, className }: { status: InvoiceStatus; className?: string }) {
  const { cls, Icon } = invoiceStyles[status];
  return (
    <span
      data-status={status}
      className={cn("inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap [&_svg]:size-4", cls, className)}
    >
      <Icon aria-hidden />
      {invoiceStatusLabel[status]}
    </span>
  );
}
