import { networkInterfaces } from "node:os";
import { isLanAddress } from "./isLanAddress";

/** Best local private IPv4 address for the LAN pairing link, preferring standard home Wi-Fi interfaces. */
export function lanIpAddress(): string | null {
  const interfaces = networkInterfaces();
  const preferredOrder = Object.keys(interfaces).sort((a, b) => {
    const score = (name: string) => (name === "en0" ? 0 : /^en\d+$/.test(name) ? 1 : /^wl/.test(name) ? 2 : 3);
    return score(a) - score(b);
  });
  for (const name of preferredOrder) {
    for (const entry of interfaces[name] ?? []) {
      if (entry.family === "IPv4" && !entry.internal && isLanAddress(entry.address)) {
        return entry.address;
      }
    }
  }
  return null;
}
