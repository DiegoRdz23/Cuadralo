import { customerSchema, type CustomerData } from "@/lib/sales/schema";

/**
 * Receiver tax-data checks for CFDI 4.0, run before we ask Facturapi to stamp.
 * Sources: SAT Anexo 20 catalogs c_RegimenFiscal and c_UsoCFDI (column "Régimen Fiscal Receptor").
 * Pure and dependency-free so the same rules run in the browser form and on the server.
 */

export type PersonType = "FISICA" | "MORAL";

// RFC: 3 letters (moral) or 4 letters (física) + YYMMDD + 2-char homoclave + check digit (digit or "A").
const RFC_MORAL = /^[A-ZÑ&]{3}(\d{2})(\d{2})(\d{2})[A-Z\d]{2}[A\d]$/;
const RFC_FISICA = /^[A-ZÑ&]{4}(\d{2})(\d{2})(\d{2})[A-Z\d]{2}[A\d]$/;

/** Generic RFCs: público en general and foreign residents. */
export const GENERIC_RFCS = ["XAXX010101000", "XEXX010101000"] as const;

/** c_RegimenFiscal: which person type may hold each regime. */
export const REGIME_PERSON: Record<string, readonly PersonType[]> = {
  "601": ["MORAL"],
  "603": ["MORAL"],
  "605": ["FISICA"],
  "606": ["FISICA"],
  "607": ["FISICA"],
  "608": ["FISICA"],
  "610": ["FISICA", "MORAL"],
  "611": ["FISICA"],
  "612": ["FISICA"],
  "614": ["FISICA"],
  "615": ["FISICA"],
  "616": ["FISICA"],
  "620": ["MORAL"],
  "621": ["FISICA"],
  "622": ["MORAL"],
  "623": ["MORAL"],
  "624": ["MORAL"],
  "625": ["FISICA"],
  "626": ["FISICA", "MORAL"],
};

// Regimes that may deduct business purchases and expenses (G01–G03, I01–I08).
const BUSINESS = ["601", "603", "606", "612", "620", "621", "622", "623", "624", "625", "626"] as const;

/** c_UsoCFDI: allowed receiver regimes for the uses we offer. S01 accepts every regime. */
export const USE_REGIMES: Record<string, readonly string[]> = {
  G01: BUSINESS,
  G02: BUSINESS,
  G03: BUSINESS,
  I04: BUSINESS,
  S01: Object.keys(REGIME_PERSON),
};

/** Corporate-type suffixes that CFDI 4.0 forbids in the receiver name (it must match the Constancia). */
const CORPORATE_SUFFIX =
  /[\s,]+(S\.?\s?A\.?\s?P\.?\s?I\.?|S\.?\s?A\.?\s?B\.?|S\.?\s?A\.?|S\.?\s?DE\s?R\.?\s?L\.?|S\.?\s?C\.?|A\.?\s?C\.?|S\.?\s?A\.?\s?S\.?)(\s+DE\s+C\.?\s?V\.?)?\.?$/;

function validDate(yy: string, mm: string, dd: string): boolean {
  const m = Number(mm);
  const d = Number(dd);
  if (m < 1 || m > 12 || d < 1) return false;
  // Year 2000 is a leap year, and 1900 is not; YY alone can't tell, so allow Feb 29 for any YY divisible by 4.
  const days = [31, Number(yy) % 4 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  return d <= days;
}

/** "FISICA" (13 chars), "MORAL" (12 chars), or null when the RFC is malformed. */
export function rfcPersonType(rfc: string): PersonType | null {
  const v = rfc.trim().toUpperCase();
  const fisica = RFC_FISICA.exec(v);
  if (fisica) return validDate(fisica[1], fisica[2], fisica[3]) ? "FISICA" : null;
  const moral = RFC_MORAL.exec(v);
  if (moral) return validDate(moral[1], moral[2], moral[3]) ? "MORAL" : null;
  return null;
}

export function isGenericRfc(rfc: string): boolean {
  return (GENERIC_RFCS as readonly string[]).includes(rfc.trim().toUpperCase());
}

/** CP: 5 digits; Mexican codes start at 01000. */
export function isValidZip(zip: string): boolean {
  return /^\d{5}$/.test(zip) && Number(zip) >= 1000;
}

export function hasCorporateSuffix(name: string): boolean {
  return CORPORATE_SUFFIX.test(name.trim().toUpperCase());
}

export type FiscalField = "taxId" | "legalName" | "taxSystem" | "zip" | "cfdiUse";

/**
 * Cross-field checks the base schema can't do. Returns the first problem per field
 * (keys are CustomerData fields), in Spanish, ready to show next to each input.
 */
export function fiscalErrors(c: Pick<CustomerData, FiscalField>): Partial<Record<FiscalField, string>> {
  const out: Partial<Record<FiscalField, string>> = {};
  const taxId = c.taxId.trim().toUpperCase();
  const regime = c.taxSystem.trim();
  const use = c.cfdiUse.trim().toUpperCase();

  const generic = isGenericRfc(taxId);
  const person = generic ? "FISICA" : rfcPersonType(taxId);
  if (!person) {
    out.taxId =
      taxId.length === 12 || taxId.length === 13
        ? "Revisa el RFC: la fecha o la homoclave no son válidas"
        : "El RFC tiene 13 caracteres (persona física) o 12 (empresa)";
  }

  if (!isValidZip(c.zip.trim())) out.zip = "Escribe el código postal de 5 dígitos de tu Constancia de Situación Fiscal";

  if (hasCorporateSuffix(c.legalName)) {
    out.legalName = "Escribe la razón social sin el régimen societario (sin «S.A. de C.V.»), igual que en tu Constancia";
  }

  if (generic) {
    // Público en general / extranjero: SAT only accepts régimen 616 and uso S01.
    if (regime !== "616") out.taxSystem = "Con un RFC genérico el régimen debe ser 616 · Sin obligaciones fiscales";
    if (use !== "S01") out.cfdiUse = "Con un RFC genérico el uso debe ser S01 · Sin efectos fiscales";
    return out;
  }

  const allowedPersons = REGIME_PERSON[regime];
  if (!allowedPersons) {
    out.taxSystem = "Elige un régimen fiscal de la lista";
  } else if (person && !allowedPersons.includes(person)) {
    out.taxSystem =
      person === "MORAL"
        ? "Ese régimen es de personas físicas, pero el RFC es de empresa (12 caracteres)"
        : "Ese régimen es de empresas, pero el RFC es de persona física (13 caracteres)";
  }

  const allowedRegimes = USE_REGIMES[use];
  if (!allowedRegimes) {
    out.cfdiUse = "Elige un uso de CFDI de la lista";
  } else if (allowedPersons && !allowedRegimes.includes(regime)) {
    out.cfdiUse = "Ese uso de CFDI no aplica a tu régimen fiscal. Para tu régimen usa S01 · Sin efectos fiscales";
  }
  return out;
}

/** Base customer schema (format) + SAT cross-field rules. Use it wherever a customer enters tax data. */
export const fiscalCustomerSchema = customerSchema.superRefine((c, ctx) => {
  for (const [field, message] of Object.entries(fiscalErrors(c))) {
    ctx.addIssue({ code: "custom", path: [field], message });
  }
});
