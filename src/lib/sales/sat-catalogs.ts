// Small subsets of SAT catalogs for the demo form (c_RegimenFiscal, c_UsoCFDI).
export const taxSystems = [
  { code: "601", label: "601 · General de Ley Personas Morales" },
  { code: "603", label: "603 · Personas Morales con Fines no Lucrativos" },
  { code: "605", label: "605 · Sueldos y Salarios" },
  { code: "606", label: "606 · Arrendamiento" },
  { code: "612", label: "612 · Personas Físicas con Actividades Empresariales y Profesionales" },
  { code: "616", label: "616 · Sin obligaciones fiscales" },
  { code: "621", label: "621 · Incorporación Fiscal" },
  { code: "625", label: "625 · Plataformas Tecnológicas" },
  { code: "626", label: "626 · Régimen Simplificado de Confianza" },
] as const;

export const cfdiUses = [
  { code: "G03", label: "G03 · Gastos en general" },
  { code: "G01", label: "G01 · Adquisición de mercancías" },
  { code: "I04", label: "I04 · Equipo de cómputo y accesorios" },
  { code: "S01", label: "S01 · Sin efectos fiscales" },
] as const;
