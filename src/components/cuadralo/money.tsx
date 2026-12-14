import { cn, formatMXN } from "@/lib/utils";

const sizes = {
  sm: "text-sm",
  md: "text-base font-semibold",
  lg: "font-heading text-2xl font-bold",
  xl: "font-heading text-[49px] leading-none font-extrabold sm:text-[61px]",
} as const;

/** Amount in pesos, MXN format. */
export function Money({
  amount,
  size = "md",
  className,
}: {
  amount: number;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return <span className={cn("whitespace-nowrap", sizes[size], className)}>{formatMXN(amount)}</span>;
}
