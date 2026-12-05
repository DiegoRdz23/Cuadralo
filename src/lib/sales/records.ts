import type { CustomerData } from "./schema";
import type { InvoiceStatus, SaleMode, SaleStatus } from "./types";

/** sales/{saleId}: private (includes tax data). Dates become Firestore Timestamps. */
export interface SaleRecord {
  id: string;
  numRef: string;
  mode: SaleMode;
  concept: string;
  amount: number;
  status: SaleStatus;
  codiQrId: string;
  createdBy: string;
  createdAt: Date;
  expiresAt: Date;
  customer?: CustomerData;
  invoice: { status: InvoiceStatus };
}

/** publicSales/{saleId}: what /cobro shows. No tax or personal data. */
export interface PublicSaleRecord {
  status: SaleStatus;
  amount: number;
  concept: string;
  qrString: string;
  mode: SaleMode;
  createdAt: Date;
  expiresAt: Date;
}
