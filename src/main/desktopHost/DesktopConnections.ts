import type { WebSocket } from "ws";
import type { HostIpc } from "../ipc/HostIpc";
import { currentPlatform } from "../platform/currentPlatform";
import type { SessionManager } from "../sessions/SessionManager";
import { DesktopConnection } from "./DesktopConnection";

/** Windows on other computers that show this computer's sessions. */
export class DesktopConnections {
  private readonly open = new Map<DesktopConnection, { overTailscale: boolean }>();

  constructor(private readonly ipc: HostIpc, private readonly sessions: SessionManager) {}

  accept(ws: WebSocket, { sessionId, overTailscale }: { sessionId?: string; overTailscale: boolean }): void {
    const { ipc, sessions } = this;
    const connection = new DesktopConnection(ws, { ipc, sessions, sessionId, version: currentPlatform.get().version });
    this.open.set(connection, { overTailscale });
    connection.closed.addEventListener("abort", () => this.open.delete(connection), { once: true });
  }

  /** They were let in with a token or a setting that no longer holds. */
  closeAll({ onlyTailscale = false } = {}): void {
    for (const [connection, { overTailscale }] of this.open) if (overTailscale || !onlyTailscale) connection.close();
  }
}
