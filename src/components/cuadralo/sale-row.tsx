import Link from "next/link";
import type { InvoiceStatus, SaleStatus } from "@/lib/sales/types";
import { cn } from "@/lib/utils";
import { InvoiceActions } from "./invoice-actions";
import { Money } from "./money";
import { InvoiceStatusPill, SaleStatusPill } from "./status-pill";
import { VerifyPaymentButton } from "./verify-payment-button";

export interface SaleRowData {
  id: string;
  concept: string;
  numRef: string;
  amount: number;
  status: SaleStatus;
  invoice: InvoiceStatus;
  /** Set when the CFDI was issued but the email to the customer failed. */
  invoiceEmailError?: string;
  time: string;
  /** Where the row opens (the charge screen, to show its QR again). */
  href?: string;
  /** Show "Verificar pago" (only while pending and not expired). */
  verifiable?: boolean;
  /** Landing example: invoice buttons can be pressed but do nothing. */
  demo?: boolean;
}

/** One ledger line. `highlight` briefly marks a row that just changed state. */
export function SaleRow({ sale, highlight = false }: { sale: SaleRowData; highlight?: boolean }) {
  return (
    <li
      className={cn(
        "relative grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 border-b border-grid px-4 py-3 last:border-b-0 @xl:grid-cols-[minmax(0,1fr)_auto_8.5rem_9.5rem]",
        "transition-[background-color,box-shadow] duration-[var(--duration-pay)] motion-reduce:transition-none",
        // Just changed state: green wash plus a left rule, like a line ticked off in the ledger.
        highlight && "bg-paid/15 shadow-[inset_4px_0_0_var(--c-paid)]",
        sale.href && "hover:bg-muted/40 focus-within:bg-muted/40",
      )}
    >
      <div className="min-w-0">
        <p className="truncate font-medium">
          {sale.href ? (
            // Stretched link: the whole row is clickable, keyboard focus lands on the concept.
            <Link
              href={sale.href}
              aria-label={`Abrir cobro: ${sale.concept}`}
              className="rounded-sm outline-none after:absolute after:inset-0 focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              {sale.concept}
            </Link>
          ) : (
            sale.concept
          )}
        </p>
        <p className="text-sm text-muted-foreground">
          Ref. {sale.numRef}, {sale.time}
        </p>
      </div>
      <Money amount={sale.amount} className="text-right" />
      <div className="col-span-2 flex flex-wrap items-center gap-3 @xl:col-span-1">
        <SaleStatusPill status={sale.status} className={cn(highlight && sale.status === "PAID" && "cq-pop")} />
      </div>
      <InvoiceStatusPill status={sale.invoice} className="col-span-2 @xl:col-span-1" />
      {sale.verifiable ? (
        // Above the stretched link (z-10 inside the component) so it stays clickable.
        <VerifyPaymentButton saleId={sale.id} className="col-span-2 @xl:col-span-4" />
      ) : null}
      <InvoiceActions
        saleId={sale.id}
        invoice={sale.invoice}
        emailError={sale.invoiceEmailError}
        demo={sale.demo}
        className="col-span-2 @xl:col-span-4"
      />
    </li>
  );
}
