/**
 * Whether a socket peer address belongs to a private, link-local, or loopback network.
 * Keeps LAN link restricted to the local network even if a router forwards the port.
 */
export function isLanAddress(rawAddress: string | undefined): boolean {
  if (!rawAddress) return false;
  const address = rawAddress.toLowerCase().replace(/^::ffff:/, "");
  if (address === "::1" || address.startsWith("fe80:") || address.startsWith("fc") || address.startsWith("fd")) {
    return true;
  }
  const parts = address.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b] = parts as [number, number, number, number];
  if (a === 127 || a === 10) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return a === 169 && b === 254;
}
