/** pey numRef: ^[0-9]{1,7}$. Counter wraps back to 1 after 9,999,999. */
export const NUM_REF_MAX = 9_999_999;

export function nextNumRef(current: number | undefined): number {
  const n = Math.floor(current ?? 0) + 1;
  return n > NUM_REF_MAX || n < 1 ? 1 : n;
}
