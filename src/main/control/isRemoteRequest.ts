import type { IncomingMessage } from "node:http";
import { viaLan } from "./viaLan";
import { viaTailscaleServe } from "./viaTailscaleServe";

/** Whether this came from another device, over Tailscale or the local network, rather than from this computer. */
export function isRemoteRequest(req: IncomingMessage): boolean {
  return viaLan(req) || viaTailscaleServe(req);
}
