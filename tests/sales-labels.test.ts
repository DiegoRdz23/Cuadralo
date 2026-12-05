import { describe, expect, it } from "vitest";
import { effectiveSaleStatus } from "@/lib/sales/types";
import { invoiceStatusLabel, saleStatusLabel } from "@/lib/sales/labels";
import { formatMXN } from "@/lib/utils";

describe("sale status", () => {
  it("derives Vencida only for pending sales past expiresAt", () => {
    expect(effectiveSaleStatus("PENDING", 1000, 999)).toBe("PENDING");
    expect(effectiveSaleStatus("PENDING", 1000, 1000)).toBe("EXPIRED");
    expect(effectiveSaleStatus("PAID", 1000, 5000)).toBe("PAID");
  });

  it("uses the glossary labels", () => {
    expect(saleStatusLabel.PAID).toBe("Pagada");
    expect(saleStatusLabel.AMOUNT_MISMATCH).toBe("Monto distinto");
    expect(invoiceStatusLabel.ISSUED).toBe("Factura enviada");
  });

  it("formats pesos as MXN", () => {
    expect(formatMXN(3450)).toBe("$3,450.00");
    expect(formatMXN(0.01)).toBe("$0.01");
  });
});

import { parseAmount } from "@/lib/sales/amount";

describe("parseAmount", () => {
  it("accepts commas, dollar signs and spaces", () => {
    expect(parseAmount("1,280.50")).toBe(1280.5);
    expect(parseAmount("$ 0.01")).toBe(0.01);
    expect(Number.isNaN(parseAmount(""))).toBe(true);
    expect(Number.isNaN(parseAmount("abc"))).toBe(true);
  });
});

import { formatCountdown } from "@/lib/sales/countdown";

describe("formatCountdown", () => {
  it("formats mm:ss and clamps at zero", () => {
    expect(formatCountdown(900_000)).toBe("15:00");
    expect(formatCountdown(65_400)).toBe("1:06");
    expect(formatCountdown(-5)).toBe("0:00");
  });
});
