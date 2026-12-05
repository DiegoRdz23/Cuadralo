import type { InvoiceStatus, SaleStatus } from "./types";

// Copy follows the glossary in CLAUDE.md §9.4.
export const saleStatusLabel: Record<SaleStatus, string> = {
  PENDING: "Pendiente",
  PAID: "Pagada",
  EXPIRED: "Vencida",
  AMOUNT_MISMATCH: "Monto distinto",
};

export const invoiceStatusLabel: Record<InvoiceStatus, string> = {
  NOT_REQUESTED: "Sin factura",
  PENDING: "Factura pendiente",
  ISSUED: "Factura enviada",
  FAILED: "Factura con error",
};
