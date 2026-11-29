/** "Expires Nov 30, 11:35 AM" for a reset credit's expiry. */
export function formatCreditExpiry(expiresAt: number): string {
  const when = new Date(expiresAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  return `Expires ${when}`;
}
