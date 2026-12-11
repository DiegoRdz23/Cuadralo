/** "4" → "MESA 4"; anything else is kept as typed. Max 40 chars (pey concept limit). */
export function tableConcept(table: string): string {
  const t = table.trim().toUpperCase();
  if (!t) return "CONSUMO EN MESA";
  return (/^\d+$/.test(t) ? `MESA ${t}` : t).slice(0, 40);
}
