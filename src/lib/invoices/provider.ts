import type { CustomerData } from "@/lib/sales/schema";

/**
 * Invoice provider boundary (CLAUDE.md §5). Facturapi implements it in
 * ./facturapi.ts; tests use a fake. Only fields confirmed in the official
 * SDK types (facturapi@6.1.0) are modelled here.
 */

/** Facturapi `Invoice.status`. */
export type ProviderInvoiceStatus = "pending" | "valid" | "canceled" | "draft" | "failed";

export interface ProviderInvoice {
  id: string;
  status: ProviderInvoiceStatus;
  /** Folio fiscal; absent while pending. */
  uuid?: string | null;
  /** SAT verification URL (same as the PDF's QR). Not a credential. */
  verificationUrl?: string | null;
}

export interface IssueInvoiceRequest {
  /** Our sale id, stored as Facturapi `external_id` (searchable, exact match). */
  externalId: string;
  /** Facturapi `idempotency_key`: unique per attempt. */
  idempotencyKey: string;
  customer: CustomerData;
  concept: string;
  /** Total charged in MXN, VAT included. */
  amount: number;
}

export type InvoiceFileFormat = "pdf" | "xml";

export interface InvoiceProvider {
  issue(req: IssueInvoiceRequest): Promise<ProviderInvoice>;
  retrieve(id: string): Promise<ProviderInvoice>;
  /** Latest invoice with this external_id that is valid or pending, if any. */
  findByExternalId(externalId: string): Promise<ProviderInvoice | null>;
  sendByEmail(id: string, email: string): Promise<void>;
  /** Short-lived signed URL. Never store it (Facturapi treats it as a credential). */
  downloadUrl(id: string, format: InvoiceFileFormat): Promise<{ url: string; expiresAt: string | null }>;
}

export class InvoiceProviderError extends Error {
  constructor(
    /** HTTP status; 0 = network or unknown. */
    public readonly status: number,
    message: string,
    public readonly code?: string,
    public readonly logId?: string,
  ) {
    super(message);
    this.name = "InvoiceProviderError";
  }

  /** Spanish, actionable, safe to show the seller. */
  get userMessage(): string {
    return invoiceErrorMessage(this);
  }
}

export function invoiceErrorMessage(e: Pick<InvoiceProviderError, "status" | "message" | "code">): string {
  if (e.status === 401 || e.status === 403) {
    return "La llave de Facturapi no es válida. Revisa FACTURAPI_KEY en Vercel.";
  }
  if (e.status === 429) return "Facturapi está limitando solicitudes. Reintenta la factura en un minuto.";
  if (e.status === 0 || e.status >= 500) return "Facturapi no respondió. Reintenta la factura en unos minutos.";
  if (e.status === 400 || e.status === 422) {
    // Facturapi validation messages are in Spanish and point at the field to fix.
    const detail = e.message?.trim();
    return detail ? `Facturapi rechazó la factura: ${detail}` : "Facturapi rechazó los datos fiscales. Revísalos y reintenta.";
  }
  return "No se pudo timbrar la factura. Reintenta en unos minutos.";
}
