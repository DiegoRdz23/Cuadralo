import { describe, expect, it } from "vitest";
import { PeyError } from "@/lib/pey/client";
import type { CreateCodiQrInput } from "@/lib/pey/types";
import { NUM_REF_MAX, nextNumRef } from "@/lib/sales/numref";
import type { PublicSaleRecord, SaleRecord } from "@/lib/sales/records";
import { createSaleSchema } from "@/lib/sales/schema";
import { createSale, SALE_EXPIRATION_SECONDS, type SalesStore } from "@/lib/sales/service";

// In-memory fakes: test-only (CLAUDE.md: fakes live only in tests).
function memoryStore() {
  let counter = 41;
  const saved: { sale: SaleRecord; pub: PublicSaleRecord }[] = [];
  const store: SalesStore = {
    newSaleId: () => "sale_1",
    reserveNumRef: async () => String((counter = nextNumRef(counter))),
    saveSale: async (sale, pub) => {
      saved.push({ sale, pub });
    },
  };
  return { store, saved };
}

const now = () => new Date("2026-12-06T18:00:00Z");

describe("createSale", () => {
  it("creates the pey QR with numRef, saleId metadata and 15 min expiration, then saves both docs", async () => {
    const { store, saved } = memoryStore();
    const calls: CreateCodiQrInput[] = [];
    const pey = { createCodiQr: async (i: CreateCodiQrInput) => (calls.push(i), { id: "IDC123", qrString: "QR" }) };
    const input = createSaleSchema.parse({ concept: "Lente 50 mm", amount: 3450 });

    const out = await createSale(input, "uid_1", { store, pey, now });

    expect(out).toEqual({ saleId: "sale_1" });
    expect(calls[0]).toEqual({
      amount: 3450,
      concept: "LENTE 50 MM",
      expiration: SALE_EXPIRATION_SECONDS,
      numRef: "42",
      metadata: { saleId: "sale_1" },
    });
    const { sale, pub } = saved[0];
    expect(sale).toMatchObject({ id: "sale_1", numRef: "42", status: "PENDING", codiQrId: "IDC123", createdBy: "uid_1" });
    expect(sale.invoice.status).toBe("NOT_REQUESTED");
    expect(sale.expiresAt.getTime() - sale.createdAt.getTime()).toBe(900_000);
    expect(pub).toEqual({
      status: "PENDING",
      amount: 3450,
      concept: "LENTE 50 MM",
      qrString: "QR",
      mode: "VENDOR",
      createdAt: sale.createdAt,
      expiresAt: sale.expiresAt,
    });
    expect(pub).not.toHaveProperty("customer");
  });

  it("marks the invoice pending when tax data is captured, and keeps it out of publicSales", async () => {
    const { store, saved } = memoryStore();
    const pey = { createCodiQr: async () => ({ id: "IDC", qrString: "QR" }) };
    const input = createSaleSchema.parse({
      concept: "Tripié",
      amount: 1280,
      customer: { legalName: "Ana López", taxId: "loaa800101ab1", taxSystem: "612", zip: "64000", email: "ANA@x.mx", cfdiUse: "g03" },
    });
    await createSale(input, "uid", { store, pey, now });
    expect(saved[0].sale.invoice.status).toBe("PENDING");
    expect(saved[0].sale.customer?.taxId).toBe("LOAA800101AB1");
    expect(saved[0].sale.customer?.legalName).toBe("ANA LÓPEZ");
    expect(saved[0].sale.customer?.email).toBe("ana@x.mx");
    expect(saved[0].sale.concept).toBe("TRIPIÉ");
    expect(saved[0].pub).not.toHaveProperty("customer");
  });

  it("saves nothing when pey fails", async () => {
    const { store, saved } = memoryStore();
    const pey = {
      createCodiQr: async () => {
        throw new PeyError(400, "INVALID_STATE", "API key does not have CoDi enabled");
      },
    };
    const input = createSaleSchema.parse({ concept: "X", amount: 1 });
    await expect(createSale(input, "uid", { store, pey, now })).rejects.toBeInstanceOf(PeyError);
    expect(saved).toHaveLength(0);
  });
});

describe("createSaleSchema", () => {
  it("rejects concepts over 40 chars, non-positive amounts and 3 decimals", () => {
    expect(createSaleSchema.safeParse({ concept: "x".repeat(41), amount: 1 }).success).toBe(false);
    expect(createSaleSchema.safeParse({ concept: "x", amount: 0 }).success).toBe(false);
    expect(createSaleSchema.safeParse({ concept: "x", amount: 1.005 }).success).toBe(false);
    expect(createSaleSchema.safeParse({ concept: "x", amount: 0.01 }).success).toBe(true);
  });

  it("validates RFC and tax codes", () => {
    const base = { legalName: "A", taxSystem: "612", zip: "64000", email: "a@b.mx", cfdiUse: "G03" };
    expect(createSaleSchema.safeParse({ concept: "x", amount: 1, customer: { ...base, taxId: "XAXX010101000" } }).success).toBe(true);
    expect(createSaleSchema.safeParse({ concept: "x", amount: 1, customer: { ...base, taxId: "BAD" } }).success).toBe(false);
  });
});

describe("nextNumRef", () => {
  it("increments and wraps after 9,999,999", () => {
    expect(nextNumRef(undefined)).toBe(1);
    expect(nextNumRef(41)).toBe(42);
    expect(nextNumRef(NUM_REF_MAX)).toBe(1);
  });
});
