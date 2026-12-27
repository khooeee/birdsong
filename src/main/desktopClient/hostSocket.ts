import { createHash } from "node:crypto";
import { lookup, type LookupOptions } from "node:dns";
import { connect as connectPlain, type Socket } from "node:net";
import { connect as connectTls } from "node:tls";
import type { HostAddress } from "./HostAddress";

const CONNECT_TIMEOUT_MS = 10_000;

type Done = (error: Error | null, socket?: Socket) => void;
type Found = (error: NodeJS.ErrnoException | null, address: string | { address: string; family: number }[], family?: number) => void;

/**
 * Opens the connection for a request or WebSocket to another computer, as Node's `createConnection`. On the local
 * network no public authority can vouch for a computer, so only the certificate from the pairing link is accepted,
 * and the socket is handed over, for the token to be sent, once it matched.
 */
export function hostSocket({ host, port, secure, certificate, ip }: HostAddress) {
  return (_options: unknown, done: Done): Socket | undefined => {
    if (!secure) return connectPlain({ host, port });
    if (!certificate) return connectTls({ host, port, servername: host });
    const socket = connectTls({ host, port, servername: host, rejectUnauthorized: false, lookup: lookupOr(ip) });
    const fail = (error: Error) => {
      socket.destroy();
      done(error);
    };
    socket.once("error", fail);
    socket.setTimeout(CONNECT_TIMEOUT_MS, () => fail(new Error("Timed out")));
    socket.once("secureConnect", () => {
      const { raw } = socket.getPeerCertificate();
      const found = raw && createHash("sha256").update(raw).digest("base64url");
      if (found !== certificate) return fail(new Error("Its certificate doesn't match the pairing link"));
      socket.off("error", fail);
      socket.setTimeout(0);
      done(null, socket);
    });
    return undefined;
  };
}

/** Find a name as usual, else fall back to `ip`. */
function lookupOr(ip: string | null) {
  return (name: string, options: LookupOptions, found: Found): void => {
    lookup(name, options, (error, address, family) => {
      if (!error || !ip) return found(error, address as string, family);
      if (options.all) found(null, [{ address: ip, family: 4 }]);
      else found(null, ip, 4);
    });
  };
}
