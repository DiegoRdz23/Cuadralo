import { cn } from "@/lib/utils";
import { Money } from "./money";

const tones = {
  paid: "border-l-paid",
  pending: "border-l-pending",
  expired: "border-l-grid",
} as const;

/** Day total for one payment state. The colored left rule matches the status pill. */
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
    <div className={cn("rounded-lg border border-l-4 bg-card px-4 py-3", tones[tone])}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <Money amount={amount} size="lg" className="mt-1 block" />
      <p className="mt-0.5 text-sm text-muted-foreground">
        {count} {count === 1 ? "venta" : "ventas"}
      </p>
    </div>
  );
}
