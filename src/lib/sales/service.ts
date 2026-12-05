import type { CreateCodiQrInput, CreateCodiQrResult } from "@/lib/pey/types";
import type { PublicSaleRecord, SaleRecord } from "./records";
import type { CreateSaleData } from "./schema";

/** QR lifetime: 15 min (pey requires 0 or ≥ 360 s). */
export const SALE_EXPIRATION_SECONDS = 15 * 60;

export interface SalesStore {
  newSaleId(): string;
  reserveNumRef(): Promise<string>;
  saveSale(sale: SaleRecord, pub: PublicSaleRecord): Promise<void>;
}

export interface CodiQrCreator {
  createCodiQr(input: CreateCodiQrInput): Promise<CreateCodiQrResult>;
}

export interface CreateSaleDeps {
  store: SalesStore;
  pey: CodiQrCreator;
  now?: () => Date;
}

/**
 * Creates a sale with its own CoDi charge. pey is called first: if it fails,
 * nothing is saved (the reserved numRef is simply skipped).
 */
export async function createSale(
  input: CreateSaleData,
  sellerUid: string,
  { store, pey, now = () => new Date() }: CreateSaleDeps,
): Promise<{ saleId: string }> {
  const saleId = store.newSaleId();
  const numRef = await store.reserveNumRef();

  const qr = await pey.createCodiQr({
    amount: input.amount,
    concept: input.concept,
    expiration: SALE_EXPIRATION_SECONDS,
    numRef,
    metadata: { saleId },
  });

  const createdAt = now();
  const expiresAt = new Date(createdAt.getTime() + SALE_EXPIRATION_SECONDS * 1000);

  const sale: SaleRecord = {
    id: saleId,
    numRef,
    mode: input.mode,
    concept: input.concept,
    amount: input.amount,
    status: "PENDING",
    codiQrId: qr.id,
    createdBy: sellerUid,
    createdAt,
    expiresAt,
    ...(input.customer ? { customer: input.customer } : {}),
    invoice: { status: input.customer ? "PENDING" : "NOT_REQUESTED" },
  };

  const pub: PublicSaleRecord = {
    status: "PENDING",
    amount: input.amount,
    concept: input.concept,
    qrString: qr.qrString,
    mode: input.mode,
    createdAt,
    expiresAt,
  };

  await store.saveSale(sale, pub);
  return { saleId };
}
