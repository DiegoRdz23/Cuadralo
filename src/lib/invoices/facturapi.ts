import "server-only";
import Facturapi, { FacturapiError } from "facturapi";
import type {
  InvoiceFileFormat,
  InvoiceProvider,
  IssueInvoiceRequest,
  ProviderInvoice,
  ProviderInvoiceStatus,
} from "./provider";
import { InvoiceProviderError } from "./provider";

// TODO(confirm) with an accountant: CoDi settles over SPEI → "03 Transferencia electrónica de fondos".
export const PAYMENT_FORM = "03";
// TODO(confirm): demo SAT product key. "01010101" = "No existe en el catálogo". Override with FACTURAPI_PRODUCT_KEY.
export const DEFAULT_PRODUCT_KEY = "01010101";
// TODO(confirm): VAT 16 % included in the price; no withholdings (ISR/IVA) for the demo seller.
export const VAT_RATE = 0.16;

export interface FacturapiInvoiceOptions {
  productKey?: string;
}

/** Pure mapping from our request to Facturapi's `invoices.create` body (type I, PUE). */
export function buildInvoiceBody(req: IssueInvoiceRequest, opts: FacturapiInvoiceOptions = {}) {
  const c = req.customer;
  return {
    type: "I" as const,
    customer: {
      legal_name: c.legalName,
      tax_id: c.taxId,
      tax_system: c.taxSystem,
      email: c.email,
      address: { zip: c.zip },
    },
    items: [
      {
        quantity: 1,
        product: {
          description: req.concept,
          product_key: opts.productKey || DEFAULT_PRODUCT_KEY,
          price: req.amount,
          tax_included: true,
          taxes: [{ type: "IVA" as const, rate: VAT_RATE }],
        },
      },
    ],
    use: c.cfdiUse,
    payment_form: PAYMENT_FORM,
    payment_method: "PUE" as const,
    currency: "MXN",
    external_id: req.externalId,
    idempotency_key: req.idempotencyKey,
  };
}

type InvoicesApi = Pick<
  Facturapi["invoices"],
  "create" | "retrieve" | "list" | "sendByEmail" | "downloadPdfUrl" | "downloadXmlUrl"
>;

interface RawInvoice {
  id?: unknown;
  status?: unknown;
  uuid?: unknown;
  verification_url?: unknown;
}

const STATUSES: readonly ProviderInvoiceStatus[] = ["pending", "valid", "canceled", "draft", "failed"];

function toProviderInvoice(raw: unknown): ProviderInvoice {
  const r = (raw ?? {}) as RawInvoice;
  if (typeof r.id !== "string") throw new InvoiceProviderError(0, "Unexpected Facturapi invoice response");
  const status = STATUSES.includes(r.status as ProviderInvoiceStatus) ? (r.status as ProviderInvoiceStatus) : "pending";
  return {
    id: r.id,
    status,
    uuid: typeof r.uuid === "string" ? r.uuid : null,
    verificationUrl: typeof r.verification_url === "string" ? r.verification_url : null,
  };
}

function toProviderError(e: unknown): InvoiceProviderError {
  if (e instanceof InvoiceProviderError) return e;
  if (e instanceof FacturapiError) return new InvoiceProviderError(e.status ?? 0, e.message, e.code, e.logId);
  const status = typeof (e as { status?: unknown })?.status === "number" ? (e as { status: number }).status : 0;
  return new InvoiceProviderError(status, e instanceof Error ? e.message : "Unknown Facturapi error");
}

async function call<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    throw toProviderError(e);
  }
}

export class FacturapiProvider implements InvoiceProvider {
  private readonly invoices: InvoicesApi;

  constructor(
    apiKeyOrClient: string | { invoices: InvoicesApi },
    private readonly opts: FacturapiInvoiceOptions = {},
  ) {
    this.invoices = typeof apiKeyOrClient === "string" ? new Facturapi(apiKeyOrClient).invoices : apiKeyOrClient.invoices;
  }

  async issue(req: IssueInvoiceRequest): Promise<ProviderInvoice> {
    return toProviderInvoice(await call(() => this.invoices.create(buildInvoiceBody(req, this.opts))));
  }

  async retrieve(id: string): Promise<ProviderInvoice> {
    return toProviderInvoice(await call(() => this.invoices.retrieve(id)));
  }

  async findByExternalId(externalId: string): Promise<ProviderInvoice | null> {
    const res = (await call(() => this.invoices.list({ external_id: externalId, limit: 10 }))) as { data?: unknown[] };
    const found = (res.data ?? []).map(toProviderInvoice);
    return found.find((i) => i.status === "valid") ?? found.find((i) => i.status === "pending") ?? null;
  }

  async sendByEmail(id: string, email: string): Promise<void> {
    const res = (await call(() => this.invoices.sendByEmail(id, { email }))) as { ok?: boolean } | undefined;
    if (res && res.ok === false) throw new InvoiceProviderError(0, "Facturapi did not send the email");
  }

  async downloadUrl(id: string, format: InvoiceFileFormat) {
    const res = (await call(() =>
      format === "pdf" ? this.invoices.downloadPdfUrl(id) : this.invoices.downloadXmlUrl(id),
    )) as { url?: unknown; expires_at?: unknown };
    if (typeof res.url !== "string") throw new InvoiceProviderError(0, "Unexpected Facturapi download response");
    const exp = res.expires_at;
    return {
      url: res.url,
      expiresAt: exp instanceof Date ? exp.toISOString() : typeof exp === "string" ? exp : null,
    };
  }
}
