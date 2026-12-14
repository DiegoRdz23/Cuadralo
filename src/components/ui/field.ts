/**
 * Shared look for text inputs and selects in every form (login, nueva venta, mesa, factura).
 * Border is --input (3.7:1 on white, WCAG 1.4.11); invalid fields turn red.
 */
export const inputClass = [
  "h-11 w-full rounded-xl border border-input bg-sheet px-3 text-base text-ink outline-none shadow-[inset_2px_2px_5px_#dde4ec]",
  "transition-[border-color] duration-150 motion-reduce:transition-none", // focus ring appears at once, never faded in
  "placeholder:text-muted-foreground/80 hover:border-ink/60",
  "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring",
  "aria-[invalid=true]:border-alert disabled:cursor-not-allowed disabled:opacity-60",
].join(" ");
