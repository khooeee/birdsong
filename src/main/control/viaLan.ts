import type { IncomingMessage } from "node:http";
import type { TLSSocket } from "node:tls";

/** Whether a device on the local network sent this: only `LanServer` speaks TLS, the localhost server is plain http. */
export function viaLan(req: IncomingMessage): boolean {
  return (req.socket as Partial<TLSSocket>).encrypted === true;
}
