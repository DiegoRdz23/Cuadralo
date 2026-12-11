import { describe, expect, it } from "vitest";
import {
  fiscalCustomerSchema,
  fiscalErrors,
  hasCorporateSuffix,
  isValidZip,
  rfcPersonType,
} from "@/lib/invoices/validation";

const base = {
  legalName: "JUAN PEREZ LOPEZ",
  taxId: "PELJ800101AB1",
  taxSystem: "612",
  zip: "06600",
  email: "juan@example.com",
  cfdiUse: "G03",
};

describe("rfcPersonType", () => {
  it("13 characters is persona física, 12 is persona moral", () => {
    expect(rfcPersonType("PELJ800101AB1")).toBe("FISICA");
    expect(rfcPersonType("ABC010203XY9")).toBe("MORAL");
    expect(rfcPersonType("ñaj800101aba")).toBe("MORAL"); // trims and uppercases
  });

  it("accepts Ñ and & in the name part", () => {
    expect(rfcPersonType("MUÑO800101AB1")).toBe("FISICA");
    expect(rfcPersonType("A&B010203XY9")).toBe("MORAL");
  });

  it("rejects a wrong length, an impossible date or a bad check digit", () => {
    expect(rfcPersonType("PELJ800101AB")).toBeNull(); // 12 chars but 4 letters
    expect(rfcPersonType("PELJ801301AB1")).toBeNull(); // month 13
    expect(rfcPersonType("PELJ800230AB1")).toBeNull(); // Feb 30
    expect(rfcPersonType("PELJ800229AB1")).toBe("FISICA"); // 1980 is a leap year
    expect(rfcPersonType("PELJ810229AB1")).toBeNull();
    expect(rfcPersonType("PELJ800101ABZ")).toBeNull(); // check digit is a digit or A
    expect(rfcPersonType("PELJ800101ABA")).toBe("FISICA");
    expect(rfcPersonType("")).toBeNull();
  });
});

describe("isValidZip", () => {
  it("needs 5 digits from 01000", () => {
    expect(isValidZip("06600")).toBe(true);
    expect(isValidZip("99999")).toBe(true);
    expect(isValidZip("00999")).toBe(false);
    expect(isValidZip("6600")).toBe(false);
    expect(isValidZip("066OO")).toBe(false);
  });
});

describe("hasCorporateSuffix", () => {
  it("catches the usual corporate suffixes", () => {
    for (const n of ["ACME SA DE CV", "ACME, S.A. DE C.V.", "ACME S. DE R.L. DE C.V.", "ACME SAPI DE CV", "FUNDACION X A.C.", "DESPACHO SC"]) {
      expect(hasCorporateSuffix(n), n).toBe(true);
    }
  });
  it("leaves plain names alone", () => {
    for (const n of ["ACME", "ROSA MARIA SALAS", "CASA DE CAMBIO", "JUAN PEREZ LOPEZ"]) {
      expect(hasCorporateSuffix(n), n).toBe(false);
    }
  });
});

describe("fiscalErrors", () => {
  it("passes a valid persona física with G03", () => {
    expect(fiscalErrors(base)).toEqual({});
  });

  it("passes a valid persona moral with 601 + G03 and RESICO for both", () => {
    expect(fiscalErrors({ ...base, legalName: "ACME", taxId: "ABC010203XY9", taxSystem: "601" })).toEqual({});
    expect(fiscalErrors({ ...base, legalName: "ACME", taxId: "ABC010203XY9", taxSystem: "626" })).toEqual({});
    expect(fiscalErrors({ ...base, taxSystem: "626" })).toEqual({});
  });

  it("flags a regime that doesn't match the RFC type", () => {
    expect(fiscalErrors({ ...base, taxSystem: "601" }).taxSystem).toMatch(/de empresas/);
    expect(fiscalErrors({ ...base, taxId: "ABC010203XY9", legalName: "ACME", taxSystem: "612" }).taxSystem).toMatch(
      /de personas físicas/,
    );
  });

  it("flags a CFDI use the regime can't take (sueldos y salarios with G03) and allows S01", () => {
    expect(fiscalErrors({ ...base, taxSystem: "605" }).cfdiUse).toMatch(/S01/);
    expect(fiscalErrors({ ...base, taxSystem: "605", cfdiUse: "S01" })).toEqual({});
    expect(fiscalErrors({ ...base, taxSystem: "616", cfdiUse: "G01" }).cfdiUse).toBeDefined();
  });

  it("flags unknown codes", () => {
    expect(fiscalErrors({ ...base, taxSystem: "999" }).taxSystem).toBeDefined();
    expect(fiscalErrors({ ...base, cfdiUse: "Z99" }).cfdiUse).toBeDefined();
  });

  it("generic RFC needs 616 + S01", () => {
    expect(fiscalErrors({ ...base, taxId: "XAXX010101000", taxSystem: "616", cfdiUse: "S01" })).toEqual({});
    const e = fiscalErrors({ ...base, taxId: "XAXX010101000" });
    expect(e.taxSystem).toMatch(/616/);
    expect(e.cfdiUse).toMatch(/S01/);
  });

  it("explains a malformed RFC by length", () => {
    expect(fiscalErrors({ ...base, taxId: "PEL" }).taxId).toMatch(/13 caracteres/);
    expect(fiscalErrors({ ...base, taxId: "PELJ801301AB1" }).taxId).toMatch(/fecha o la homoclave/);
  });

  it("flags zip and corporate suffix", () => {
    expect(fiscalErrors({ ...base, zip: "00100" }).zip).toBeDefined();
    expect(fiscalErrors({ ...base, legalName: "ACME SA DE CV", taxId: "ABC010203XY9", taxSystem: "601" }).legalName).toMatch(
      /régimen societario/,
    );
  });
});

describe("fiscalCustomerSchema", () => {
  it("normalizes like the base schema and reports issues by field", () => {
    const ok = fiscalCustomerSchema.safeParse({ ...base, taxId: " pelj800101ab1 ", legalName: "juan perez lopez" });
    expect(ok.success).toBe(true);
    if (ok.success) expect(ok.data.taxId).toBe("PELJ800101AB1");

    const bad = fiscalCustomerSchema.safeParse({ ...base, taxSystem: "601" });
    expect(bad.success).toBe(false);
    if (!bad.success) expect(bad.error.issues.map((i) => i.path.join("."))).toContain("taxSystem");
  });
});
