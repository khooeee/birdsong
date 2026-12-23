import { randomBytes } from "node:crypto";
import { createServer, type Server } from "node:http";
import type { AppSettings } from "../../shared/appSettings";
import { errorMessage } from "../../shared/errorMessage";
import type { RemoteStatus } from "../../shared/remoteStatus";
import type { SessionManager } from "../sessions/SessionManager";
import type { VoiceAgent } from "../voice/VoiceAgent";
import { CrashRecovery } from "../lifecycle/CrashRecovery";
import { KeepAwake } from "../remote/KeepAwake";
import { RemoteEventHub } from "../remote/RemoteEventHub";
import { BadgePush } from "../push/BadgePush";
import { LiveActivityPush } from "../push/LiveActivityPush";
import { LiveActivityTokens } from "../push/LiveActivityTokens";
import { PushSender } from "../push/PushSender";
import { TurnPush } from "../push/TurnPush";
import { computerName } from "../remote/computerName";
import { pairingLink } from "../remote/pairingLink";
import { tailscaleDnsName } from "../remote/tailscaleDnsName";
import { tailscaleServeFor } from "../remote/tailscaleServeFor";
import { clearControlFile, writeControlFile, type ControlEndpoint } from "./controlFile";
import { createRemoteToken } from "./createRemoteToken";
import { LanServer } from "./LanServer";
import { liveControlEndpoint } from "./liveControlEndpoint";
import { loadRemoteToken } from "./loadRemoteToken";
import { sendJson } from "./sendJson";

type ControlSettings = Pick<AppSettings, "remoteEnabled" | "controlPort" | "tailscaleServePort" | "lanEnabled" | "lanPort">;

/**
 * Localhost control API for scripts (via control.json) and the iOS app (via `tailscale serve`), plus the
 * MCP server every session uses. Always on; `remoteEnabled` only gates requests that come through Tailscale.
 * Scripts, phones and LAN devices (CoreS3) have separate tokens, so rotating one never cuts off another.
 */
export class ControlServer {
  private hub: RemoteEventHub;
  /** Shared push sender; turn and cron alerts both go through it. */
  readonly push: PushSender;
  /** Live Activity push tokens handed over by the iOS app, one per running activity. */
  readonly liveActivityTokens = new LiveActivityTokens();
  private liveActivityPush: LiveActivityPush;
  private lan: LanServer;
  readonly crashRecovery = new CrashRecovery([process.execPath, ...process.argv.slice(1)]);
  private keepAwake = new KeepAwake();
  private server: Server | null = null;
  /** Local scripts' token is `endpoint.token`; this one is the iOS app's. */
  private remoteToken = "";
  private endpoint: ControlEndpoint | null = null;
  private wantedPort = 0;
  private remoteEnabled = false;
  private tailscaleServePort = 8443;
  private error: string | null = null;
  private applying = Promise.resolve();

  constructor(
    private sessions: SessionManager,
    private voice: VoiceAgent,
    private openFiles: (paths: string[]) => void,
  ) {
    this.hub = new RemoteEventHub(sessions);
    this.push = new PushSender(sessions);
    this.liveActivityPush = new LiveActivityPush(sessions, this.liveActivityTokens);
    this.lan = new LanServer({
      sessions,
      hub: this.hub,
      voice,
      openFiles,
      devices: this.push.devices,
      liveActivityTokens: this.liveActivityTokens,
      refreshLiveActivity: (sessionId) => this.liveActivityPush.refresh(sessionId),
    });
    new TurnPush(sessions, this.push);
    new BadgePush(sessions, this.push);
  }

  /** Start, or move to a new port, to match settings; calls apply in order. */
  apply(settings: ControlSettings): Promise<void> {
    return this.enqueue(() => this.reconcile(settings));
  }

  /** Replace the mobile token; the apps need the new link, and control.json scripts keep theirs. */
  rotateToken(): Promise<void> {
    return this.enqueue(() => this.swapToken());
  }

  /** Replace the LAN link token; phones and local scripts keep theirs. */
  rotateLanToken(): Promise<void> {
    return this.enqueue(() => this.lan.rotateToken());
  }

  stop(): Promise<void> {
    return this.enqueue(async () => {
      this.keepAwake.set(false);
      await this.lan.stop();
      await this.close();
      this.crashRecovery.set(false);
      liveControlEndpoint.set(null);
    });
  }

  async status(): Promise<RemoteStatus> {
    // Still reported when unticked, so Settings can show how to stop serving.
    const serve = this.endpoint ? await tailscaleServeFor(this.endpoint.port) : null;
    const lan = this.lan.status();
    const off = {
      token: this.endpoint ? this.remoteToken : null,
      link: null,
      serveCommand: null,
      servedUrl: serve?.url ?? null,
      unserveCommand: serve?.offCommand ?? null,
      lan,
    };
    if (!this.remoteEnabled) return { ...off, error: null };
    if (!this.endpoint || this.error) return { ...off, error: this.error ?? "The control server is not running." };
    const host = await tailscaleDnsName();
    const serveCommand = `tailscale serve --bg --https=${this.tailscaleServePort} ${this.endpoint.port}`;
    if (!host) return { ...off, serveCommand, error: "Tailscale is not installed or not logged in." };
    const link = pairingLink(host, this.tailscaleServePort, this.remoteToken, await computerName());
    return { ...off, link, serveCommand, error: null };
  }

  private async reconcile({ remoteEnabled, controlPort, tailscaleServePort, lanEnabled, lanPort }: ControlSettings): Promise<void> {
    this.crashRecovery.set(remoteEnabled && process.env.BIRDSONG_CONTROL !== "0");
    this.remoteEnabled = remoteEnabled;
    this.tailscaleServePort = tailscaleServePort;
    await this.lan.apply(lanEnabled, lanPort);
    if (process.env.BIRDSONG_CONTROL === "0") return liveControlEndpoint.set(null);
    if (this.server && controlPort === this.wantedPort) return this.updateKeepAwake();
    await this.close();
    this.wantedPort = controlPort;
    this.error = null;
    try {
      this.remoteToken = await loadRemoteToken();
      const server = await this.listenFixedOrRandom(controlPort);
      const port = (server.address() as { port: number }).port;
      this.server = server;
      // New every start: scripts re-read control.json, so a token leaked into a transcript dies with this run.
      const token = randomBytes(24).toString("hex");
      this.endpoint = { port, token, spec: `http://127.0.0.1:${port}/` };
      await writeControlFile(this.endpoint);
      console.log(`[control] listening on ${this.endpoint.spec}`);
    } catch (error) {
      this.error = `Could not start the control server: ${errorMessage(error)}`;
      console.warn(`[control] ${this.error}`);
    }
    this.updateKeepAwake();
    // Sessions starting meanwhile wait for this to build their MCP server URL.
    liveControlEndpoint.set(this.endpoint);
  }

  /** Only while a remote device can connect on its configured port, not a random fallback. */
  private updateKeepAwake(): void {
    this.keepAwake.set((this.remoteEnabled && this.endpoint?.port === this.wantedPort) || this.lan.activeOnWantedPort);
  }

  /** One failed task must not wedge the ones after it. */
  private enqueue(task: () => Promise<void>): Promise<void> {
    const run = this.applying.then(task);
    this.applying = run.catch(() => undefined);
    return run;
  }

  private async swapToken(): Promise<void> {
    this.remoteToken = await createRemoteToken();
    // The phone's open event streams were authorized with the old token; local ones just reconnect.
    this.hub.closeAll();
  }

  /** A busy fixed port (e.g. another Birdsong build) still leaves agents a random one. */
  private async listenFixedOrRandom(port: number): Promise<Server> {
    try {
      return await this.listen(port);
    } catch (error) {
      this.error = `Port ${port} is busy (${errorMessage(error)}), so the mobile apps can't connect.`;
      console.warn(`[control] ${this.error}`);
      return this.listen(0);
    }
  }

  private async listen(port: number): Promise<Server> {
    const { handleServerRequest } = await import("./handleServerRequest");
    const { handleVoiceUpgrade } = await import("./voiceUpgradeRoute");
    const server = createServer((req, res) => {
      const baseUrl = this.endpoint?.spec ?? `http://127.0.0.1:${port}/`;
      // A throw before any route answers (e.g. a malformed %-escape) must not leave the socket hanging.
      void handleServerRequest(req, res, {
        localToken: this.endpoint?.token ?? "",
        remoteToken: this.remoteToken,
        baseUrl,
        sessions: this.sessions,
        hub: this.hub,
        voice: this.voice,
        openFiles: this.openFiles,
        devices: this.push.devices,
        liveActivityTokens: this.liveActivityTokens,
        refreshLiveActivity: (sessionId) => this.liveActivityPush.refresh(sessionId),
        remoteEnabled: () => this.remoteEnabled,
      }).catch((error) => {
        if (res.headersSent) res.end();
        else sendJson(res, 400, { error: errorMessage(error) });
      });
    });
    server.on("upgrade", (req, socket, head) => {
      handleVoiceUpgrade(req, socket, head, {
        remoteToken: this.remoteToken,
        remoteEnabled: () => this.remoteEnabled,
        voice: this.voice,
      });
    });
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, "127.0.0.1", () => {
        server.off("error", reject);
        resolve();
      });
    });
    return server;
  }

  private async close(): Promise<void> {
    const server = this.server;
    const endpoint = this.endpoint;
    this.server = null;
    this.endpoint = null;
    if (endpoint) await clearControlFile(endpoint);
    if (!server) return;
    this.hub.closeAll();
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}
