// pey API types. Only fields confirmed in docs.pey.mx/openapi.json (see docs/plans/H3.md).

export interface CreateCodiQrInput {
  /** Pesos (not cents). */
  amount: number;
  /** ≤ 40 chars, shown to the payer. */
  concept?: string;
  /** Seconds. 0 = no expiration; otherwise ≥ 360. The QR can be paid more than once until it expires. */
  expiration?: number;
  /** ^[0-9]{1,7}$ */
  numRef?: string;
  /** ≤ 50 scalar pairs; returned as strings in the webhook's metadata.externalMetadata. */
  metadata?: Record<string, string | number | boolean | null>;
}

export interface CreateCodiQrResult {
  /** IDC assigned by Banxico. */
  id: string;
  qrString: string;
}

/** One item of GET /transaction/codi/qr/{id} (CLAUDE.md §6.4), trimmed to what we keep. */
export interface CodiQrTransaction {
  id: string;
  /** "PENDING" | "PAID" per docs; kept as string so an unknown value is never read as paid. */
  status: string;
  /** Pesos. */
  amount: number;
  /** Unix seconds, only once paid. TODO(confirm): seconds like the webhook's datePaid. */
  datePaid?: number;
}

export type PeyErrorType =
  | "INVALID_REQUEST"
  | "INCOMPLETE_PARAMETERS"
  | "NOT_FOUND"
  | "PEY_CONSISTENCY_ERROR"
  | "INVALID_STATE"
  | "INVALID_AMOUNT"
  | "INVALID_PARAMETER"
  | "CALL_LIMIT_REACHED"
  | "INTERNAL_SERVER_ERROR"
  | "SERVICE_UNAVAILABLE"
  | "FLAGS_UNAVAILABLE"
  | "NETWORK_ERROR"
  | "UNKNOWN";
