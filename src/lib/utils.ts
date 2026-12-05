import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

/** Formats pesos (not cents) as MXN, e.g. 150 → "$150.00". */
export function formatMXN(amount: number): string {
  return mxn.format(amount);
}
