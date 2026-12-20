import { isIP } from "node:net";

/**
 * Whether the Host header is valid for direct LAN requests: an IP literal, `localhost`, or a `.local`
 * mDNS name. Blocks DNS rebinding from public domains pointing at a local IP address.
 */
export function allowedLanHost(host: string | undefined): boolean {
  if (!host) return false;
  const trimmed = host.trim().toLowerCase();
  if (trimmed.startsWith("[")) {
    const close = trimmed.indexOf("]");
    return close > 1 && isIP(trimmed.slice(1, close)) === 6;
  }
  const name = trimmed.replace(/:\d+$/, "");
  return name === "localhost" || name.endsWith(".local") || isIP(name) === 4;
}
