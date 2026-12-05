/** "1,280.50" / "$1280.5" → 1280.5; NaN when not a number. */
export function parseAmount(raw: string): number {
  const clean = raw.replace(/[$,\s]/g, "");
  return clean === "" ? NaN : Number(clean);
}
