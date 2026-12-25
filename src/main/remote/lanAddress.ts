import { networkInterfaces } from "node:os";

const PRIVATE_IPV4 = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;
/** VPNs, virtual machines and containers, which other devices on the network can't reach. */
const VIRTUAL = /^(utun|tun|tap|wg|tailscale|bridge|br-|docker|veth|virbr|vmnet|vnic)/;

/** This computer's IPv4 address on the local network, or null when it isn't on one. */
export function lanAddress(): string | null {
  for (const [name, addresses] of Object.entries(networkInterfaces())) {
    if (VIRTUAL.test(name)) continue;
    const match = addresses?.find((a) => a.family === "IPv4" && !a.internal && PRIVATE_IPV4.test(a.address));
    if (match) return match.address;
  }
  return null;
}
