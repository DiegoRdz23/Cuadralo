import { z } from "zod";

const RFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/;

export const customerSchema = z.object({
  // Uppercase like the SAT's records (Facturapi validates the name against the RFC).
  legalName: z.string().trim().toUpperCase().min(1, "Escribe la razón social o nombre").max(300),
  taxId: z
    .string()
    .trim()
    .toUpperCase()
    .regex(RFC, "El RFC no tiene un formato válido"),
  taxSystem: z.string().trim().regex(/^\d{3}$/, "El régimen fiscal es un código de 3 dígitos (ej. 612)"),
  zip: z.string().trim().regex(/^\d{5}$/, "El código postal tiene 5 dígitos"),
  email: z.email("Escribe un correo válido").trim().toLowerCase(),
  cfdiUse: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{1,2}\d{2}$/, "El uso de CFDI es un código como G03 o S01"),
});

export const createSaleSchema = z.object({
  concept: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, "Escribe qué estás cobrando")
    .max(40, "El concepto puede tener hasta 40 caracteres (lo ve tu cliente en su banco)"),
  amount: z
    .number({ error: "Escribe el monto" })
    .positive("El monto debe ser mayor a cero")
    .max(999_999.99, "El monto máximo es $999,999.99")
    .refine((n) => Math.abs(Math.round(n * 100) - n * 100) < 1e-6, "Usa máximo dos decimales"),
  mode: z.enum(["VENDOR", "RESTAURANT"]).default("VENDOR"),
  customer: customerSchema.optional(),
});

export type CreateSaleInput = z.input<typeof createSaleSchema>;
export type CreateSaleData = z.output<typeof createSaleSchema>;
export type CustomerData = z.output<typeof customerSchema>;

/** First issue per field, for form display. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}
