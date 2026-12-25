import type { IncomingMessage } from "node:http";
import { viaLan } from "./viaLan";

/**
 * Whether the Host header names this server: loopback for scripts and agents, a tailnet name for `tailscale serve`,
 * or a `.local` name on the local network. Anything else is refused to block DNS rebinding, where a web page points
 * its own domain at this server so the browser treats it as same-origin. Tailscale issues every `ts.net` name and
 * public DNS has no `.local`, so a page cannot make either one resolve here.
 */
export function allowedHost(req: IncomingMessage): boolean {
  const name = (req.headers.host ?? "").replace(/:\d+$/, "").toLowerCase();
  if (viaLan(req)) return name.endsWith(".local");
  return name === "127.0.0.1" || name === "localhost" || name.endsWith(".ts.net");
}
