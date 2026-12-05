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
