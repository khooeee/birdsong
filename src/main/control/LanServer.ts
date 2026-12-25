import { createServer, type Server } from "node:https";
import type { Socket } from "node:net";
import { errorMessage } from "../../shared/errorMessage";
import { lanCertificate } from "../remote/lanCertificate";
import { lanPairingLink } from "../remote/lanPairingLink";
import type { ControlHandlers } from "./controlHandlers";

/** Longer than the phones keep an idle connection, so a request never goes out on one this side just closed. */
const KEEP_ALIVE_MS = 6 * 60_000;

/**
 * The control API for phones on the same network, without Tailscale. It is a separate server so the localhost one,
 * which takes the local scripts' token, never leaves this computer. Always https, with Birdsong's own certificate.
 */
export class LanServer {
  private server: Server | null = null;
  private sockets = new Set<Socket>();
  private port = 0;
  private certificateSha256 = "";
  /** Why it isn't listening, when it should be. */
  error: string | null = null;

  get listening(): boolean {
    return this.server !== null;
  }

  /** Listen on `port`, or stop when it is null. */
  async apply(port: number | null, handlers: ControlHandlers): Promise<void> {
    if (this.server && port === this.port) return;
    await this.close();
    this.error = null;
    if (port === null) return;
    try {
      const { key, cert, sha256 } = await lanCertificate();
      this.server = await this.listen(port, createServer({ key, cert }, handlers.request), handlers);
      this.port = port;
      this.certificateSha256 = sha256;
      console.log(`[control] listening on the local network, port ${port}`);
    } catch (error) {
      this.error = `Could not listen on local network port ${port}: ${errorMessage(error)}`;
      console.warn(`[control] ${this.error}`);
    }
  }

  /** The pairing link, or null while not listening. */
  async link(token: string): Promise<string | null> {
    return this.server ? lanPairingLink(this.port, token, this.certificateSha256) : null;
  }

  async close(): Promise<void> {
    const server = this.server;
    this.server = null;
    if (!server) return;
    const closed = new Promise<void>((resolve) => server.close(() => resolve()));
    // Voice sockets too, which `closeAllConnections` leaves open.
    for (const socket of this.sockets) socket.destroy();
    await closed;
  }

  private async listen(port: number, server: Server, handlers: ControlHandlers): Promise<Server> {
    server.keepAliveTimeout = KEEP_ALIVE_MS;
    server.on("upgrade", handlers.upgrade);
    server.on("connection", (socket: Socket) => {
      this.sockets.add(socket);
      socket.once("close", () => this.sockets.delete(socket));
    });
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, () => {
        server.off("error", reject);
        resolve();
      });
    });
    return server;
  }
}
