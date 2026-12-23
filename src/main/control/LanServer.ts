import { createServer, type Server } from "node:http";
import type { LiveActivityTokens } from "../push/LiveActivityTokens";
import type { PushDevices } from "../push/PushDevices";
import type { RemoteEventHub } from "../remote/RemoteEventHub";
import type { SessionManager } from "../sessions/SessionManager";
import type { VoiceAgent } from "../voice/VoiceAgent";
import { errorMessage } from "../../shared/errorMessage";
import type { LanStatus } from "../../shared/remoteStatus";
import { allowedLanHost } from "./allowedLanHost";
import { createLanToken } from "./createLanToken";
import { isLanAddress } from "./isLanAddress";
import { lanIpAddress } from "./lanIpAddress";
import { loadLanToken } from "./loadLanToken";
import { sendJson } from "./sendJson";

type LanDeps = {
  sessions: SessionManager;
  hub: RemoteEventHub;
  voice: VoiceAgent;
  openFiles: (paths: string[]) => void;
  devices: PushDevices;
  liveActivityTokens: LiveActivityTokens;
  refreshLiveActivity: (sessionId: string) => void;
};

/**
 * Optional HTTP + WebSocket listener on 0.0.0.0 for local-network devices without Tailscale
 * (e.g. CoreS3). Closed whenever `lanEnabled` is false; uses its own full-access token so
 * disabling or rotating it never affects phone pairings or local scripts.
 */
export class LanServer {
  private server: Server | null = null;
  private token = "";
  private enabled = false;
  private wantedPort = 0;
  private activePort: number | null = null;
  private error: string | null = null;

  constructor(private readonly deps: LanDeps) {}

  get activeOnWantedPort(): boolean {
    return this.enabled && this.activePort === this.wantedPort;
  }

  async apply(lanEnabled: boolean, lanPort: number): Promise<void> {
    this.enabled = lanEnabled;
    if (process.env.BIRDSONG_CONTROL === "0" || !lanEnabled) {
      this.wantedPort = lanPort;
      this.error = null;
      await this.close();
      return;
    }
    if (this.server && lanPort === this.wantedPort) return;
    await this.close();
    this.wantedPort = lanPort;
    this.error = null;
    try {
      this.token = await loadLanToken();
      this.server = await this.listen(lanPort);
      this.activePort = lanPort;
      console.log(`[lan] listening on http://0.0.0.0:${lanPort}/`);
    } catch (error) {
      this.error = `Could not start LAN link on port ${lanPort}: ${errorMessage(error)}`;
      console.warn(`[lan] ${this.error}`);
    }
  }

  async rotateToken(): Promise<void> {
    this.token = await createLanToken();
    // Drop open LAN sockets and event streams so the old token stops working right away.
    this.server?.closeAllConnections();
  }

  stop(): Promise<void> {
    this.enabled = false;
    return this.close();
  }

  status(): LanStatus {
    const off: LanStatus = { token: this.token || null, link: null, address: null, error: null };
    if (!this.enabled) return off;
    if (this.error || this.activePort === null) {
      return { ...off, error: this.error ?? "LAN link is not running." };
    }
    const ip = lanIpAddress();
    if (!ip) {
      return { ...off, error: "No local network IPv4 address detected." };
    }
    const address = `http://${ip}:${this.activePort}`;
    const link = `birdsong-lan://${ip}:${this.activePort}?token=${this.token}`;
    return { token: this.token, link, address, error: null };
  }

  private async listen(port: number): Promise<Server> {
    const { handleServerRequest } = await import("./handleServerRequest");
    const { handleVoiceUpgrade } = await import("./voiceUpgradeRoute");
    const server = createServer((req, res) => {
      if (!isLanAddress(req.socket.remoteAddress)) {
        return sendJson(res, 403, { error: "LAN link accepts only local network addresses." });
      }
      if (!allowedLanHost(req.headers.host)) {
        return sendJson(res, 403, { error: "Unexpected Host header" });
      }
      const baseUrl = `http://${req.headers.host ?? `127.0.0.1:${port}`}/`;
      void handleServerRequest(req, res, {
        localToken: "",
        remoteToken: this.token,
        baseUrl,
        sessions: this.deps.sessions,
        hub: this.deps.hub,
        voice: this.deps.voice,
        openFiles: this.deps.openFiles,
        devices: this.deps.devices,
        liveActivityTokens: this.deps.liveActivityTokens,
        refreshLiveActivity: this.deps.refreshLiveActivity,
        remoteEnabled: () => false,
        lan: true,
      }).catch((error) => {
        if (res.headersSent) res.end();
        else sendJson(res, 400, { error: errorMessage(error) });
      });
    });
    server.on("upgrade", (req, socket, head) => {
      if (!isLanAddress(req.socket.remoteAddress)) {
        socket.on("error", () => {});
        socket.end("HTTP/1.1 403 Refused\r\nConnection: close\r\n\r\n");
        return;
      }
      handleVoiceUpgrade(req, socket, head, {
        remoteToken: this.token,
        remoteEnabled: () => false,
        voice: this.deps.voice,
        lan: true,
      });
    });
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, "0.0.0.0", () => {
        server.off("error", reject);
        resolve();
      });
    });
    return server;
  }

  private async close(): Promise<void> {
    const server = this.server;
    this.server = null;
    this.activePort = null;
    if (!server) return;
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}
