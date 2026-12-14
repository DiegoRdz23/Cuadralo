/**
 * Who may create charges. pey and Facturapi credentials belong to the team (hackathon rules
 * 7.3(c) and 7.4: no charges for third parties), so SELLER_EMAILS limits charging to the team.
 * An empty list lets any signed-in account charge.
 */
export function canChargeWith(email: string | undefined, allow: readonly string[]): boolean {
  if (!allow.length) return true;
  return !!email && allow.includes(email.toLowerCase());
}
