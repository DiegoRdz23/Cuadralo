import type { CodiQrTransaction, CreateCodiQrInput, CreateCodiQrResult, PeyErrorType } from "./types";

export class PeyError extends Error {
  constructor(
    public readonly status: number,
    public readonly type: PeyErrorType,
    message: string,
    public readonly requestId?: string | null,
  ) {
    super(message);
    this.name = "PeyError";
  }

  /** Actionable Spanish message for the seller (never includes secrets). */
  get userMessage(): string {
    return peyUserMessage(this);
  }
}

export function peyUserMessage(e: Pick<PeyError, "type" | "message">): string {
  switch (e.type) {
    case "INVALID_STATE":
      return "La cuenta de cobro aún no está activa. Usa la cuenta de pruebas o espera la activación.";
    case "PEY_CONSISTENCY_ERROR":
      return "La API key no tiene una cuenta de cobro ligada. Revisa en pey que la tienda tenga su cuenta bancaria conectada.";
    case "INVALID_AMOUNT":
      return "El monto no es válido. Usa una cantidad mayor a cero.";
    case "INVALID_PARAMETER":
    case "INVALID_REQUEST":
      return "pey rechazó los datos del cobro. Revisa concepto y monto.";
    case "CALL_LIMIT_REACHED":
      return "Se alcanzó el límite de cobros por ahora. Espera unos minutos e inténtalo de nuevo.";
    case "SERVICE_UNAVAILABLE":
    case "FLAGS_UNAVAILABLE":
      return "pey está en mantenimiento. Inténtalo de nuevo en unos minutos.";
    case "NETWORK_ERROR":
      return "No pudimos conectar con pey. Revisa tu conexión e inténtalo de nuevo.";
    default:
      return "pey no pudo crear el cobro. Inténtalo de nuevo.";
  }
}

export interface PeyClientOptions {
  apiKey: string;
  baseUrl?: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
}

export class PeyClient {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(private readonly opts: PeyClientOptions) {
    this.baseUrl = (opts.baseUrl ?? "https://api.pey.mx").replace(/\/+$/, "");
    this.fetchImpl = opts.fetch ?? fetch;
    this.timeoutMs = opts.timeoutMs ?? 15_000;
  }

  /** POST /codi/qr → { id, qrString }. Never requests generateImage. */
  async createCodiQr(input: CreateCodiQrInput): Promise<CreateCodiQrResult> {
    const body = await this.post("/codi/qr", { ...input, generateImage: false }, 201);
    if (!isRecord(body) || typeof body.id !== "string" || typeof body.qrString !== "string") {
      throw new PeyError(502, "UNKNOWN", "Unexpected response from POST /codi/qr");
    }
    return { id: body.id, qrString: body.qrString };
  }

  /**
   * GET /transaction/codi/qr/{id} → transactions of a QR we created (20 per page; first page only).
   * Only for the manual "Verificar pago" button: never call it in a loop (rate limits, 429 CALL_LIMIT_REACHED).
   * Item shape from CLAUDE.md §6.4. TODO(confirm): items[].id is the same id the webhook sends as transactionId.
   */
  async getCodiQrTransactions(codiQrId: string): Promise<CodiQrTransaction[]> {
    const body = await this.request("GET", `/transaction/codi/qr/${encodeURIComponent(codiQrId)}`, undefined, 200);
    if (!isRecord(body) || !Array.isArray(body.items)) {
      throw new PeyError(502, "UNKNOWN", "Unexpected response from GET /transaction/codi/qr/{id}");
    }
    return body.items.filter(isRecord).flatMap((item): CodiQrTransaction[] => {
      const amount = Number(item.amount);
      if (typeof item.id !== "string" || typeof item.status !== "string" || !Number.isFinite(amount)) return [];
      const datePaid = Number(item.datePaid);
      // Only what we need: no metadata (it can carry bank data we never store, §8.4).
      return [{ id: item.id, status: item.status, amount, datePaid: Number.isFinite(datePaid) && datePaid > 0 ? datePaid : undefined }];
    });
  }

  private post(path: string, payload: unknown, expected: number): Promise<unknown> {
    return this.request("POST", path, payload, expected);
  }

  private async request(method: "GET" | "POST", path: string, payload: unknown, expected: number): Promise<unknown> {
    let res: Response;
    try {
      res = await this.fetchImpl(`${this.baseUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${this.opts.apiKey}`,
          ...(payload === undefined ? {} : { "Content-Type": "application/json" }),
        },
        body: payload === undefined ? undefined : JSON.stringify(payload),
        signal: AbortSignal.timeout(this.timeoutMs),
        cache: "no-store",
      });
    } catch (e) {
      throw new PeyError(0, "NETWORK_ERROR", e instanceof Error ? e.message : "Network error");
    }
    const json: unknown = await res.json().catch(() => null);
    if (res.status === expected) return json;

    const err = isRecord(json) && isRecord(json.error) ? json.error : {};
    const type = typeof err.type === "string" ? (err.type as PeyErrorType) : "UNKNOWN";
    const message = typeof err.message === "string" ? err.message : `HTTP ${res.status}`;
    const requestId = typeof err.requestId === "string" ? err.requestId : null;
    throw new PeyError(res.status, type, message, requestId);
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}
