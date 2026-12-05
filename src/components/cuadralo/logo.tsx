import { cn } from "@/lib/utils";

/** Wordmark: a ledger square that is "checked off". */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-lg font-extrabold tracking-tight text-ink", className)}>
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <rect x="1.5" y="1.5" width="21" height="21" rx="3" fill="none" stroke="currentColor" strokeWidth="2.5" />
        <path d="M7 12.5l3.2 3.2L17.5 8.5" fill="none" stroke="var(--c-paid)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Cuádralo
    </span>
  );
}
