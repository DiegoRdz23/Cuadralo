import "server-only";
import { randomBytes } from "node:crypto";
import { adminDb } from "@/lib/firebase/admin";
import {
  getInvoiceDownloadUrl,
  issueInvoiceForSale,
  resendInvoiceEmail,
  type InvoiceFileFormat,
  type ResendResult,
} from "@/lib/invoices";
import type { CustomerData } from "@/lib/sales/schema";
import { firestoreInvoiceRequestStore } from "./firestore-store";
import * as service from "./service";

export { isTokenFormat } from "./service";
export type { RequestState, SubmitResult } from "./service";

const store = () => firestoreInvoiceRequestStore(adminDb());

/** 18 random bytes → 24 base64url chars (matches TOKEN_PATTERN). */
export const newInvoiceToken = () => randomBytes(18).toString("base64url");

/** Hook for the pey webhook (`onPaidRestaurant`): creates the one-use link for a paid RESTAURANT sale. */
export function createInvoiceRequestForSale(saleId: string): Promise<string> {
  return service.createInvoiceRequest(saleId, { store: store(), newToken: newInvoiceToken });
}

export async function getInvoiceRequestState(token: string, now = new Date()): Promise<service.RequestState> {
  if (!service.isTokenFormat(token)) return { kind: "NOT_FOUND" };
  const { req, sale } = await store().read(token);
  return service.requestState(req, sale, now);
}

export async function submitInvoiceRequest(token: string, customer: CustomerData): Promise<service.SubmitResult> {
  if (!service.isTokenFormat(token)) return { ok: false, reason: "NOT_FOUND" };
  return service.submitInvoiceRequest(token, customer, { store: store(), issue: (id) => issueInvoiceForSale(id) });
}

export type TokenDownload =
  | { ok: true; url: string; expiresAt: string | null }
  | { ok: false; reason: "NOT_FOUND" | "NOT_ISSUED" };

/** Fresh signed PDF/XML URL for the customer, only after their invoice is issued. */
export async function getInvoiceDownloadForToken(token: string, format: InvoiceFileFormat): Promise<TokenDownload> {
  if (!service.isTokenFormat(token)) return { ok: false, reason: "NOT_FOUND" };
  const { req, sale } = await store().read(token);
  const state = service.requestState(req, sale, new Date());
  if (state.kind !== "DONE" || !req) return { ok: false, reason: state.kind === "NOT_FOUND" ? "NOT_FOUND" : "NOT_ISSUED" };
  if (!state.canDownload) return { ok: false, reason: "NOT_ISSUED" };
  return getInvoiceDownloadUrl(req.saleId, format);
}

/**
 * "Reenviar a mi correo" on /factura/[token]: same window as the downloads (issued CFDI, link
 * still within INVOICE_DOWNLOAD_WINDOW_MS). Goes only to the email the customer typed in the form.
 */
export async function resendInvoiceForToken(token: string): Promise<ResendResult> {
  if (!service.isTokenFormat(token)) return { ok: false, reason: "NOT_FOUND" };
  const { req, sale } = await store().read(token);
  const state = service.requestState(req, sale, new Date());
  if (state.kind !== "DONE" || !req) return { ok: false, reason: state.kind === "NOT_FOUND" ? "NOT_FOUND" : "NOT_ISSUED" };
  if (!state.canDownload) return { ok: false, reason: "NOT_ISSUED" };
  return resendInvoiceEmail(req.saleId);
}
