import { cn } from "@/lib/utils";

/**
 * The mark: a ledger square in ink, checked off in green ("cuadrada").
 * Same geometry as src/app/icon.svg; keep both in sync.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7 shrink-0", className)} aria-hidden focusable="false">
      <rect x="1" y="1" width="30" height="30" rx="7.5" fill="var(--c-ink)" />
      <path
        d="M9 16.6l4.6 4.6L23.2 11"
        fill="none"
        stroke="var(--c-paid)"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Mark + wordmark. The accessible name is the visible word. */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 text-[1.3125rem] leading-none font-extrabold tracking-[-0.035em] text-ink",
        className,
      )}
    >
      <LogoMark />
      Cuádralo
    </span>
  );
}
