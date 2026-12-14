import { cn } from "@/lib/utils";

/**
 * Ring that empties as the charge runs out, inside a raised disc. Decorative: the text next to it
 * ("Vence en 12:30") carries the information, so it is hidden from assistive tech.
 * The last 15% turns pending amber so "almost expired" reads at a glance.
 */
export function CountdownRing({
  remainingMs,
  totalMs,
  className,
}: {
  remainingMs: number;
  totalMs: number;
  className?: string;
}) {
  const progress = Math.min(1, Math.max(0, remainingMs / totalMs));
  const low = progress <= 0.15;
  return (
    <span
      aria-hidden
      className={cn(
        "relative inline-grid size-11 shrink-0 place-items-center rounded-full bg-sheet shadow-[var(--shadow-raise-soft)]",
        className,
      )}
    >
      <svg viewBox="0 0 40 40" className="size-9 -rotate-90">
        <defs>
          <linearGradient id="cq-countdown" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--c-brand-cyan)" />
            <stop offset="100%" stopColor="var(--c-paid)" />
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r="16" fill="none" stroke="var(--c-well)" strokeWidth="5" />
        <circle
          cx="20"
          cy="20"
          r="16"
          fill="none"
          stroke={low ? "var(--c-pending)" : "url(#cq-countdown)"}
          strokeWidth="5"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset={1 - progress}
          className="transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none"
        />
      </svg>
    </span>
  );
}
