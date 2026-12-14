import { cn } from "@/lib/utils";
import { Money } from "./money";

const tones = {
  paid: "bg-paid",
  pending: "bg-pending",
  expired: "bg-muted-foreground",
} as const;

/** Day total for one payment state, on a raised surface. The colored dot matches the status pill. */
export function KpiCard({
  label,
  amount,
  count,
  tone,
}: {
  label: string;
  amount: number;
  count: number;
  tone: keyof typeof tones;
}) {
  return (
    <div className="rounded-2xl bg-card px-4 py-3 shadow-sheet">
      <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <span aria-hidden className={cn("size-2 rounded-full", tones[tone])} />
        {label}
      </p>
      <Money amount={amount} size="lg" className="mt-1 block" />
      <p className="mt-0.5 text-sm text-muted-foreground">
        {count} {count === 1 ? "venta" : "ventas"}
      </p>
    </div>
  );
}
