import { isIPv4 } from "node:net";
import type { HostAddress } from "./HostAddress";

const LOOPBACK = ["localhost", "127.0.0.1"];

/**
 * Read a `birdsong://` pairing link, by the same rules as the phones (iOS and Daylight `ServerConfig`): only tailnet
 * names, loopback, and `.local` names that come with a certificate. A link to any other host would send your prompts
 * there. Null when it isn't one.
 */
export function parsePairingLink(link: string): HostAddress | null {
  // WHATWG URLs don't lowercase or check the host of a scheme they don't know, so read it as https.
  const match = /^birdsong:\/\/(.+)$/i.exec(link.trim());
  if (!match) return null;
  let url: URL;
  try {
    url = new URL(`https://${match[1]}`);
  } catch {
    return null;
  }
  const { hostname: host, searchParams } = url;
  const token = searchParams.get("token");
  if (!token) return null;
  const local = host.endsWith(".local");
  const certificate = local ? searchParams.get("cert") : null;
  const loopback = LOOPBACK.includes(host);
  if (local ? !certificate : !loopback && !host.endsWith(".ts.net")) return null;
  const ip = searchParams.get("ip");
  return {
    host,
    port: url.port ? Number(url.port) : loopback ? 80 : 443,
    secure: !loopback,
    token,
    name: searchParams.get("name")?.trim() || null,
    certificate,
    ip: local && ip && isIPv4(ip) ? ip : null,
  };
}
