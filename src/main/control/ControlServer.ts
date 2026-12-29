import { randomBytes } from "node:crypto";
import { createServer, type Server } from "node:http";
import type { AppSettings } from "../../shared/appSettings";
import { errorMessage } from "../../shared/errorMessage";
import type { RemoteStatus } from "../../shared/remoteStatus";
import type { DesktopConnections } from "../desktopHost/DesktopConnections";
import type { SessionManager } from "../sessions/SessionManager";
import type { VoiceAgent } from "../voice/VoiceAgent";
import { currentPlatform } from "../platform/currentPlatform";
import { RemoteEventHub } from "../remote/RemoteEventHub";
import { BadgePush } from "../push/BadgePush";
import { PushSender } from "../push/PushSender";
import { TurnPush } from "../push/TurnPush";
import { computerName } from "../remote/computerName";
import { pairingLink } from "../remote/pairingLink";
import { tailscaleDnsName } from "../remote/tailscaleDnsName";
import { tailscaleServeFor } from "../remote/tailscaleServeFor";
import { clearControlFile, writeControlFile, type ControlEndpoint } from "./controlFile";
import { controlHandlers } from "./controlHandlers";
import { createRemoteToken } from "./createRemoteToken";
import { LanServer } from "./LanServer";
import { liveControlEndpoint } from "./liveControlEndpoint";
import { loadRemoteToken } from "./loadRemoteToken";

type Deps = {
  sessions: SessionManager;
  voice: VoiceAgent;
  desktops: DesktopConnections;
  /** Left out where there is no screen to open them on. */
  openFiles?: (paths: string[]) => void;
  /** Told whether access is on for other devices, which then rely on this program running. */
  onReachable?: (reachable: boolean) => void;
};

type ControlSettings = Pick<AppSettings, "remoteEnabled" | "controlPort" | "tailscaleServePort" | "lanEnabled" | "lanPort">;

/**
 * Localhost control API for scripts (via control.json) and the iOS app (via `tailscale serve`), plus the
 * MCP server every session uses. Always on; `remoteEnabled` only gates requests that come through Tailscale.
 * `lanEnabled` adds a second server for the local network, with the same routes. Windows on other computers connect
 * like phones do. Scripts and those devices have separate tokens, so rotating one never cuts off the other.
 */
export class ControlServer {
  private hub: RemoteEventHub;
  /** Shared push sender; turn and cron alerts both go through it. */
  readonly push: PushSender;
  private server: Server | null = null;
  private lan = new LanServer();
  /** Local scripts' token is `endpoint.token`; this one is the iOS app's. */
  private remoteToken = "";
  private endpoint: ControlEndpoint | null = null;
  private wantedPort = 0;
  private remoteEnabled = false;
  private tailscaleServePort = 8443;
  private lanEnabled = false;
  private error: string | null = null;
  private applying = Promise.resolve();

  constructor(private readonly deps: Deps) {
    const { sessions } = deps;
    this.hub = new RemoteEventHub(sessions);
    this.push = new PushSender(sessions);
    new TurnPush(sessions, this.push);
    new BadgePush(sessions, this.push);
  }

  /** Start, or move to a new port, to match settings; calls apply in order. */
  apply(settings: ControlSettings): Promise<void> {
    return this.enqueue(() => this.reconcile(settings));
  }

  /** Replace the mobile token and cut off every device that had it, such as a lost phone. control.json scripts keep theirs. */
  rotateToken(): Promise<void> {
    return this.enqueue(() => this.swapToken());
  }

  stop(): Promise<void> {
    return this.enqueue(async () => {
      currentPlatform.get().keepAwake(false);
      await this.lan.close();
      await this.close();
      this.deps.onReachable?.(false);
      liveControlEndpoint.set(null);
    });
  }

  /** The token in this computer's own pairing links; empty until the server has started once. */
  get mobileToken(): string {
    return this.remoteToken;
  }

  async status(): Promise<RemoteStatus> {
    // Still reported when unticked, so Settings can show how to stop serving.
    const serve = this.endpoint ? await tailscaleServeFor(this.endpoint.port) : null;
    const off = {
      token: this.endpoint ? this.remoteToken : null,
      link: null,
      serveCommand: null,
      servedUrl: serve?.url ?? null,
      unserveCommand: serve?.offCommand ?? null,
      lanLink: await this.lan.link(this.remoteToken),
      lanError: this.lanEnabled && !this.endpoint ? "The control server is not running." : this.lan.error,
    };
    if (!this.remoteEnabled) return { ...off, error: null };
    if (!this.endpoint || this.error) return { ...off, error: this.error ?? "The control server is not running." };
    const host = await tailscaleDnsName();
    const serveCommand = `tailscale serve --bg --https=${this.tailscaleServePort} ${this.endpoint.port}`;
    if (!host) return { ...off, serveCommand, error: "Tailscale is not installed or not logged in." };
    const link = pairingLink(host, this.tailscaleServePort, this.remoteToken, await computerName());
    return { ...off, link, serveCommand, error: null };
  }

  private async reconcile(settings: ControlSettings): Promise<void> {
    const { remoteEnabled, controlPort, tailscaleServePort, lanEnabled, lanPort } = settings;
    this.deps.onReachable?.((remoteEnabled || lanEnabled) && process.env.BIRDSONG_CONTROL !== "0");
    if (!remoteEnabled) this.deps.desktops.closeAll({ onlyTailscale: true });
    this.remoteEnabled = remoteEnabled;
    this.tailscaleServePort = tailscaleServePort;
    this.lanEnabled = lanEnabled;
    if (process.env.BIRDSONG_CONTROL === "0") return liveControlEndpoint.set(null);
    if (!this.server || controlPort !== this.wantedPort) await this.restart(controlPort);
    await this.lan.apply(lanEnabled && this.endpoint ? lanPort : null, await this.handlers());
    this.updateKeepAwake();
  }

  private async restart(controlPort: number): Promise<void> {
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
    // Sessions starting meanwhile wait for this to build their MCP server URL.
    liveControlEndpoint.set(this.endpoint);
  }

  /** Only while a remote device can connect on its configured port, not a random fallback. */
  private updateKeepAwake(): void {
    const tailscale = this.remoteEnabled && this.endpoint?.port === this.wantedPort;
    currentPlatform.get().keepAwake(tailscale || this.lan.listening);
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
    this.deps.desktops.closeAll();
    // Neither a call nor alerts check the token again, so end them here.
    this.deps.voice.stopPhone();
    await this.push.devices.clear();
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

  private handlers() {
    return controlHandlers(() => ({
      localToken: this.endpoint?.token ?? "",
      remoteToken: this.remoteToken,
      baseUrl: this.endpoint?.spec ?? "http://127.0.0.1/",
      ...this.deps,
      hub: this.hub,
      devices: this.push.devices,
      remoteEnabled: () => this.remoteEnabled,
    }));
  }

  private async listen(port: number): Promise<Server> {
    const handlers = await this.handlers();
    const server = createServer(handlers.request);
    server.on("upgrade", handlers.upgrade);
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
    this.deps.desktops.closeAll();
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}
