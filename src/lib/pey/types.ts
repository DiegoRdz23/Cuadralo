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

export type PeyErrorType =
  | "INVALID_REQUEST"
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
