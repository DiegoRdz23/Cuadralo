import { cn } from "@/lib/utils";

/**
 * Big check for the payment moment on /cobro. The check draws itself once
 * (cq-draw, see globals.css); with reduced motion it is simply there.
 */
export function PaidMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={cn("size-20", className)} aria-hidden focusable="false">
      <circle cx="40" cy="40" r="37" fill="var(--c-paid)" />
      <path
        className="cq-draw"
        pathLength={1}
        d="M24 41.5l10.5 10.5L57 29"
        fill="none"
        stroke="var(--c-ink)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
