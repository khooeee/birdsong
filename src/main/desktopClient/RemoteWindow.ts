import { app, session, type BrowserWindow } from "electron";
import type { BirdsongEvents, SessionEvents, SessionListPayload } from "../../shared/birdsongEvents";
import type { HostLinkStatus } from "../../shared/desktopLink/hostLinkStatus";
import type { HostChannel } from "../../shared/desktopLink/ipcChannels";
import { REMOTE_COMPUTER_ARG } from "../../shared/remoteComputerArg";
import { REMOTE_COMPUTER_ID_ARG } from "../../shared/remoteComputerIdArg";
import { TRANSCRIPT_IMAGE_SCHEME } from "../../shared/transcriptImageScheme";
import { windowDialog } from "../dialogs/windowDialog";
import { imageMimeType } from "../images/imageMimeType";
import { revealWindow } from "../lifecycle/revealWindow";
import { showDesktopAlert } from "../notifications/showDesktopAlert";
import { waitingAlert } from "../notifications/waitingAlert";
import type { SessionEvent } from "../sessions/SessionEventListener";
import type { SessionManager } from "../sessions/SessionManager";
import type { MicHolder } from "../voice/MicHolder";
import { createAppWindow } from "../windows/createAppWindow";
import { loadAppPage } from "../windows/loadAppPage";
import type { WindowMenuState } from "../windows/WindowMenuState";
import { fetchHostImage } from "./fetchHostImage";
import type { HostAddress } from "./HostAddress";
import { HostLink } from "./HostLink";
import { RemoteCatchUp } from "./RemoteCatchUp";
import { RemoteSettings } from "./RemoteSettings";
import { remotePartition } from "./remotePartition";
import { RemoteVoice } from "./RemoteVoice";
import { remoteWindowIpc } from "./remoteWindowIpc";

type Computer = { name: string; address: HostAddress };

type Deps = {
  id: string;
  computer: Computer;
  /** This computer's sessions, for its settings. */
  sessions: SessionManager;
  mic: MicHolder;
  /** The window in front, if any. */
  behind: BrowserWindow | null;
  onMenuState: () => void;
};

/** A window with another computer's sessions. Its page is the usual one; requests go to that computer instead. */
export class RemoteWindow {
  readonly win: BrowserWindow;
  private computer: Computer;
  private link: HostLink;
  private list: SessionListPayload | null = null;
  private wasConnected = false;
  private readonly settings: RemoteSettings;
  private readonly voice: RemoteVoice;
  private readonly catchUp = new RemoteCatchUp({
    call: (channel, args) => this.link.call(channel, args),
    send: (channel, payload) => this.send(channel, payload),
  });

  constructor(private readonly deps: Deps) {
    const { id, computer, sessions, behind } = deps;
    this.computer = computer;
    this.settings = new RemoteSettings(
      { get: () => sessions.getSettings(), update: (patch) => sessions.updateSettings(patch) },
      {
        read: () => this.call("settings:get", []) as ReturnType<RemoteSettings["read"]>,
        update: (patch) => this.call("settings:update", [patch]) as ReturnType<RemoteSettings["read"]>,
      },
    );
    this.serveImages(remotePartition(id));
    this.win = createAppWindow({
      title: computer.name,
      behind,
      getKeybindings: () => sessions.getSettings().keybindings,
      partition: remotePartition(id),
      args: [REMOTE_COMPUTER_ARG + encodeURIComponent(computer.name), REMOTE_COMPUTER_ID_ARG + encodeURIComponent(id)],
    });
    this.voice = new RemoteVoice({
      contents: this.win.webContents,
      computer: () => this.computer,
      mic: deps.mic,
      send: (channel, payload) => this.send(channel, payload),
    });
    this.link = this.createLink();
    remoteWindowIpc(this.win, {
      voice: this.voice,
      call: (channel, args) => this.call(channel, args),
      settings: this.settings,
      image: (name) => fetchHostImage(this.computer.address, name),
      status: () => this.link.status,
      retry: () => this.link.connect(),
      onViewSettings: deps.onMenuState,
    });
    const unsubscribe = sessions.subscribe((channel, _payload) => {
      if (channel === "settings:changed") this.sendSettings();
    });
    this.win.on("closed", () => {
      unsubscribe();
      this.voice.stop();
      this.link.close();
    });
    this.link.connect();
    loadAppPage(this.win);
  }

  get menuState(): WindowMenuState {
    const { list } = this;
    return { railMode: this.settings.railMode, hasSessions: !!list && list.pinned.length + list.unpinned.length > 0 };
  }

  /** It was renamed, or connected again with a new pairing link. */
  update(computer: Computer): void {
    const { token, certificate, ip } = this.computer.address;
    const { address } = computer;
    this.computer = computer;
    this.win.setTitle(computer.name);
    if (address.token === token && address.certificate === certificate && address.ip === ip) return;
    this.voice.stop();
    this.link.close();
    this.link = this.createLink();
    this.onStatus(this.link.status);
    this.link.connect();
  }

  /** This computer woke up. */
  refresh(): void {
    this.link.refresh();
    this.voice.refresh();
  }

  private createLink(): HostLink {
    return new HostLink({
      name: () => this.computer.name,
      address: this.computer.address,
      version: app.getVersion(),
      sessionId: () => this.list?.activeTabId ?? null,
      onEvent: (channel, payload) => this.onEvent(channel, payload),
      onConfirm: (question) => windowDialog.confirm(this.win, question),
      onStatus: (status) => this.onStatus(status),
    });
  }

  private call(channel: HostChannel, args: readonly unknown[]): Promise<unknown> {
    this.catchUp.note(channel, args);
    return this.link.call(channel, args);
  }

  private onStatus(status: HostLinkStatus): void {
    this.send("hostLink:status", status);
    if (status.state !== "connected") return;
    if (this.wasConnected) {
      void this.catchUp.run(this.list?.activeTabId ?? null);
      void this.settings.read().then(() => this.sendSettings()).catch(console.error);
    }
    this.wasConnected = true;
  }

  private onEvent<K extends keyof BirdsongEvents>(channel: K, payload: BirdsongEvents[K]): void {
    // Shortcuts are this computer's own.
    if (channel === "keybindings:changed") return;
    if (channel === "settings:changed") {
      this.settings.receive(payload as SessionEvents["settings:changed"]);
      return this.sendSettings();
    }
    if (channel === "prompt:complete") return this.promptComplete(payload as SessionEvents["prompt:complete"]);
    if (channel === "sessions:changed") this.list = payload as SessionListPayload;
    this.send(channel, payload);
    if (channel === "sessions:changed") {
      this.voice.follow(payload as SessionListPayload);
      this.deps.onMenuState();
    }
    this.alertWaiting([channel, payload] as unknown as SessionEvent);
  }

  /** The reply may have been read aloud there or on another device. Only this window's call replaces its sound. */
  private promptComplete(turn: SessionEvents["prompt:complete"]): void {
    this.send("prompt:complete", { ...turn, announced: turn.announced === true && this.voice.plays(turn.sessionId) });
  }

  private alertWaiting(event: SessionEvent): void {
    const { list, win } = this;
    const alert = waitingAlert(event, (id) => [...list?.pinned ?? [], ...list?.unpinned ?? []].find((entry) => entry.id === id));
    if (!alert || (win.isFocused() && list?.activeTabId === alert.sessionId)) return;
    const { sessionId, title, body } = alert;
    showDesktopAlert({
      title,
      subtitle: this.computer.name,
      body,
      onClick: () => {
        if (win.isDestroyed()) return;
        app.focus({ steal: true });
        revealWindow(win);
        void this.link.call("sessions:setActive", [sessionId]).catch(console.error);
      },
    });
  }

  private sendSettings(): void {
    const settings = this.settings.current();
    if (settings) this.send("settings:changed", settings);
  }

  private send<K extends keyof BirdsongEvents>(channel: K, payload: BirdsongEvents[K]): void {
    if (!this.win.isDestroyed()) this.win.webContents.send(channel, payload);
  }

  /** Transcript images are files on the other computer. */
  private serveImages(partition: string): void {
    const { protocol } = session.fromPartition(partition);
    if (protocol.isProtocolHandled(TRANSCRIPT_IMAGE_SCHEME)) protocol.unhandle(TRANSCRIPT_IMAGE_SCHEME);
    protocol.handle(TRANSCRIPT_IMAGE_SCHEME, async (request) => {
      const name = new URL(request.url).pathname.slice(1);
      try {
        const image = await fetchHostImage(this.computer.address, name);
        return new Response(new Uint8Array(image), { headers: { "Content-Type": imageMimeType(name) ?? "" } });
      } catch {
        return new Response(null, { status: 404 });
      }
    });
  }
}
