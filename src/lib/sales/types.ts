// Domain types shared by UI and server. See CLAUDE.md §8.2.
export type SaleMode = "VENDOR" | "RESTAURANT";
export type SaleStatus = "PENDING" | "PAID" | "EXPIRED" | "AMOUNT_MISMATCH";
export type InvoiceStatus = "NOT_REQUESTED" | "PENDING" | "ISSUED" | "FAILED";

/** Sale status as shown to people: expired is derived from expiresAt on read. */
export function effectiveSaleStatus(
  status: SaleStatus,
  expiresAt: Date | number,
  now: Date | number = Date.now(),
): SaleStatus {
  const exp = typeof expiresAt === "number" ? expiresAt : expiresAt.getTime();
  const t = typeof now === "number" ? now : now.getTime();
  return status === "PENDING" && t >= exp ? "EXPIRED" : status;
}
