import "server-only";
import { facturapiEnv } from "@/env";
import { adminDb } from "@/lib/firebase/admin";
import { FacturapiProvider } from "./facturapi";
import { firestoreInvoiceStore } from "./firestore-store";
import type { InvoiceFileFormat } from "./provider";
import * as service from "./service";

export type { InvoiceOutcome, IssueInvoiceResult, ResendResult, SaleInvoice } from "./service";
export { InvoiceProviderError } from "./provider";
export type { InvoiceFileFormat } from "./provider";

/** Production wiring: Firestore + Facturapi (FACTURAPI_KEY, optional FACTURAPI_PRODUCT_KEY). */
export function defaultInvoiceDeps(): service.InvoiceDeps {
  return {
    store: firestoreInvoiceStore(adminDb()),
    provider: () => {
      const env = facturapiEnv();
      return new FacturapiProvider(env.FACTURAPI_KEY, { productKey: env.FACTURAPI_PRODUCT_KEY });
    },
  };
}

/**
 * Entry point for the pey webhook (H4) and the retry endpoint.
 * Call after markPaid; it never throws and never changes the payment status.
 */
export async function issueInvoiceForSale(
  saleId: string,
  deps?: service.InvoiceDeps,
): Promise<service.IssueInvoiceResult> {
  let resolved: service.InvoiceDeps;
  try {
    resolved = deps ?? defaultInvoiceDeps();
  } catch (e) {
    console.error("invoice deps unavailable", { saleId, name: e instanceof Error ? e.name : "unknown" });
    return { outcome: "FAILED", error: "La facturación aún no está configurada en el servidor." };
  }
  return service.issueInvoiceForSale(saleId, resolved);
}

export function getInvoiceDownloadUrl(
  saleId: string,
  format: InvoiceFileFormat,
  deps: service.InvoiceDeps = defaultInvoiceDeps(),
) {
  return service.getInvoiceDownloadUrl(saleId, format, deps);
}

/** "Reenviar factura": emails the issued CFDI again to the customer's stored email (cooldown applies). */
export function resendInvoiceEmail(saleId: string, deps: service.InvoiceDeps = defaultInvoiceDeps()) {
  return service.resendInvoiceEmail(saleId, deps);
}
