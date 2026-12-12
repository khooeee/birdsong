import type { BrowserWindow } from "electron";
import { errorMessage } from "../../shared/errorMessage";
import type { VoiceConnectionEvent } from "../../shared/voiceConnectionEvent";
import { voiceOff } from "../../shared/voiceOff";
import type { VoiceStatus } from "../../shared/voiceStatus";
import type { SessionManager } from "../sessions/SessionManager";
import type { SessionObserver } from "../sessions/SessionObserver";
import { voicePreferencesPath } from "../storage/userDataPaths";
import { VoicePreferencesStore } from "./memory/VoicePreferencesStore";
import { answerToolCall } from "./answerToolCall";
import { createVoiceTools } from "./createVoiceTools";
import { CurrentVoiceCall } from "./CurrentVoiceCall";
import { PhoneMic } from "./PhoneMic";
import { prepareVoiceCall } from "./prepareVoiceCall";
import { VoiceAnnouncer } from "./VoiceAnnouncer";
import { VoiceCallMessages } from "./VoiceCallMessages";
import { VoiceChat } from "./VoiceChat";
import { VoiceConversation } from "./VoiceConversation";
import { VoiceSessionBinding } from "./VoiceSessionBinding";
import { VoiceIdleTimer } from "./VoiceIdleTimer";
import { VoiceNotices } from "./VoiceNotices";
import { VoiceRendererLink } from "./VoiceRendererLink";
import { VoiceServerEvents } from "./VoiceServerEvents";

type Deps = {
  sessions: SessionManager;
  getWindow: () => BrowserWindow | null;
};
type VoicePeer = VoiceStatus["peer"];

const MAX_RETRIES = 3;
const PHONE_WAIT_MINUTES = 1;

/** Drives one call over its sideband. The renderer or mobile app owns the WebRTC audio. */
export class VoiceAgent {
  readonly observer: SessionObserver;
  readonly preferences = new VoicePreferencesStore(voicePreferencesPath);
  readonly phoneMic = new PhoneMic({
    paused: () => this.status.micPaused,
    setPaused: (paused) => this.setMicPaused(paused),
    onMissed: () => this.callEnded("The phone didn’t confirm it muted the mic."),
    stop: () => this.stop(),
  });
  private status: VoiceStatus = voiceOff;
  private readonly conversation: VoiceConversation;
  private readonly link: VoiceRendererLink;
  private readonly notices: VoiceNotices;
  private readonly serverEvents: VoiceServerEvents;
  private readonly binding: VoiceSessionBinding;
  private readonly messages: VoiceCallMessages;
  private readonly idle = new VoiceIdleTimer(() => this.stop());
  private readonly phoneWait = new VoiceIdleTimer(() => {
    if (this.status.peer === "phone" && this.status.state === "connecting") this.fail("Lost the connection to the phone.");
  });
  private readonly call = new CurrentVoiceCall({
    onEvent: (event) => {
      if (this.status.state === "off") return;
      if (event.type === "session.updated") this.messages.capture(event.session);
      else this.serverEvents.handle(event);
    },
    onEnded: (reason) => this.callEnded(reason),
  });
  private key: string | null = null;
  /** Opened at least once since start, so drops reconnect instead of failing. */
  private opened = false;
  private retries = 0;
  private reconnecting = false;
  /** Bumped on every start, so a reconnect waiting out its backoff can tell voice restarted meanwhile. */
  private run = 0;

  constructor(private readonly deps: Deps) {
    this.link = new VoiceRendererLink(deps.getWindow);
    this.conversation = new VoiceConversation(new VoiceChat(deps.sessions, () => this.voicedId()));
    this.messages = new VoiceCallMessages(this.call, this.conversation, deps.sessions, this.preferences);
    this.notices = new VoiceNotices(
      () => this.status.state !== "off",
      (quietMs) => this.status.state === "listening" && !!this.call.current?.connected && this.conversation.isQuiet(quietMs),
      (text, requestId) => this.messages.notice(text, requestId),
    );
    this.observer = new VoiceAnnouncer(deps.sessions, this.notices, () => this.voicedId());
    this.binding = new VoiceSessionBinding(deps.sessions, {
      onClosed: () => this.stop(),
      onRenamed: (session) => {
        this.messages.renamed(session);
        this.setStatus({ sessionTitle: session.title });
      },
    });
    const tools = createVoiceTools({
      sessions: deps.sessions,
      preferences: this.preferences,
      conversation: this.conversation,
      notices: this.notices,
      sessionId: () => this.voicedId(),
      key: () => this.key,
      stopListening: () => this.status.peer === "phone" ? this.phoneMic.requestPause() : this.setMicPaused(true),
      stopVoice: () => this.stop(),
    });
    this.serverEvents = new VoiceServerEvents(this.conversation, {
      send: (event) => this.call.send(event),
      setStatus: (patch) => this.setStatus(patch),
      resetIdle: () => this.resetIdle(),
      micPaused: () => this.status.micPaused,
      stopListening: tools.stopListening,
      notices: this.notices,
      runTool: (event) => answerToolCall(event, this.call, tools, this.conversation.trigger),
    });
  }

  getStatus(): VoiceStatus {
    return { ...this.status };
  }

  /** Only the current peer's button can resume, even if a stale click arrives after a handoff. */
  setDesktopMicPaused(sessionId: string, paused: boolean): void {
    if (this.status.peer !== "desktop" || this.status.state !== "listening" || this.status.sessionId !== sessionId) return;
    this.setMicPaused(paused);
  }

  private setMicPaused(paused: boolean): void {
    if (this.status.micPaused === paused) return;
    if (this.status.peer === "desktop") this.link.command({ type: "mic", paused });
    this.setStatus({ micPaused: paused });
    if (paused) this.serverEvents.pauseInput();
    this.resetIdle();
  }

  async toggle(sessionId: string): Promise<void> {
    if (this.voicedId() === sessionId) return this.stop();
    await this.start(sessionId);
  }

  async start(sessionId: string): Promise<void> {
    this.binding.require(sessionId);
    this.stop();
    this.begin("desktop", sessionId);
    await this.connect();
  }

  /** A phone can take over from the desktop. Refuse a reconnect if voice stopped or moved meanwhile. */
  async startPhone(sessionId: string, resume: boolean, paused?: boolean): Promise<RTCIceServer[] | null> {
    const phoneOn = this.voicedId() === sessionId && this.status.peer === "phone";
    if (resume && !phoneOn) return null;
    if (paused === undefined && this.voicedId() === sessionId && this.status.micPaused) return null;
    this.binding.require(sessionId);
    if (this.voicedId() !== sessionId) this.stop();
    if (this.status.state === "off") this.begin("phone", sessionId);
    else if (this.status.peer === "desktop") this.link.command({ type: "disconnect" });
    // Either end may have paused just before the old connection dropped.
    this.setStatus({ peer: "phone", micPaused: this.status.micPaused || paused === true });
    try {
      const iceServers = await this.prepare();
      if (!iceServers) return null;
      if (paused !== undefined) this.phoneMic.start();
      this.phoneWait.reset(PHONE_WAIT_MINUTES);
      return iceServers;
    } catch (error) {
      this.fail(errorMessage(error));
      throw error;
    }
  }

  stopPhone(): void {
    if (this.status.peer === "phone") this.stop();
  }

  stop(): void {
    if (this.status.state === "off") return;
    if (this.status.peer === "desktop") this.link.command({ type: "disconnect" });
    this.endCall();
    this.key = null;
    this.phoneWait.clear();
    this.idle.clear();
    this.notices.clear();
    this.setStatus({ state: "off", activity: "idle", error: null, micPaused: false });
    this.binding.clear();
  }

  /** The peer's SDP offer → Inworld's answer, with main attached to the call (the key never leaves main). */
  async answer(offer: string, peer: VoicePeer): Promise<string> {
    const key = this.key;
    if (!key || this.status.state !== "connecting" || this.status.peer !== peer) throw new Error("Voice is not connecting.");
    const session = this.binding.require(this.status.sessionId ?? "");
    return this.messages.connect(key, offer, session, this.serverEvents);
  }

  /** Settings changed the speaking voice: switch a live call now (desktop or phone); new calls read settings. */
  voiceChanged(): void {
    if (this.status.state !== "off") this.messages.voiceChanged();
  }

  open(peer: VoicePeer): void {
    if (this.status.state !== "connecting" || this.status.peer !== peer || !this.call.current) return;
    this.opened = true;
    this.retries = 0;
    this.phoneWait.clear();
    // The sideband may already have reported a rejected session.update.
    this.setStatus({ state: "listening", activity: "idle" });
    this.resetIdle();
    this.notices.poke();
  }

  /** The renderer's peer; ignored while the phone has voice. */
  handleConnection(event: VoiceConnectionEvent): void {
    if (this.status.peer !== "desktop") return;
    if (event.type === "open") return this.open("desktop");
    if (this.status.state === "off") return;
    const reason = event.type === "failed" ? event.error : event.type === "ready" ? "The window reloaded." : "The connection closed.";
    void this.reconnect(reason);
  }

  private begin(peer: VoicePeer, sessionId: string): void {
    this.binding.set(sessionId);
    this.run += 1;
    this.opened = false;
    this.retries = 0;
    this.reconnecting = false;
    this.setStatus({ peer, sessionId, sessionTitle: this.binding.require(sessionId).title });
  }

  /** The session voice is on, or null while it is off. */
  private voicedId(): string | null {
    return this.status.state === "off" ? null : this.status.sessionId;
  }

  private async connect(): Promise<void> {
    try {
      const iceServers = await this.prepare();
      if (iceServers) this.link.command({ type: "connect", iceServers, micPaused: this.status.micPaused });
    } catch (error) {
      this.fail(errorMessage(error));
    }
  }

  /** Key, mic access and ICE servers for a new call; null if voice stopped meanwhile. */
  private async prepare(): Promise<RTCIceServer[] | null> {
    this.endCall();
    this.setStatus({ state: "connecting", activity: "idle", error: null });
    if (!this.deps.sessions.getSettings().voiceModel?.trim()) {
      if (this.status.peer === "desktop") this.link.openSettings();
      throw new Error("Enter a model in Settings → Voice.");
    }
    const { key, iceServers } = await prepareVoiceCall(this.status.peer === "desktop", () => this.link.openSettings());
    if (this.status.state !== "connecting") return null;
    this.key = key;
    return iceServers;
  }

  /** The sideband is gone: the desktop reconnects; the phone resumes by itself once it can. */
  private callEnded(reason: string): void {
    if (this.status.state === "off") return;
    if (this.status.peer === "desktop") return void this.reconnect(reason);
    this.endCall();
    this.setStatus({ state: "connecting", activity: "idle" });
    this.phoneWait.reset(PHONE_WAIT_MINUTES);
  }

  /** Drops after a successful open retry with backoff; failures before the first open are final. */
  private async reconnect(reason: string): Promise<void> {
    if (this.reconnecting) return;
    if (!this.opened || this.retries >= MAX_RETRIES) return this.fail(reason);
    this.retries += 1;
    this.reconnecting = true;
    const run = this.run;
    this.endCall();
    this.link.command({ type: "disconnect" });
    this.setStatus({ state: "connecting", activity: "idle" });
    await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** (this.retries - 1)));
    if (run !== this.run) return;
    this.reconnecting = false;
    if (this.status.state !== "connecting" || this.status.peer !== "desktop") return;
    await this.connect();
  }

  private endCall(): void {
    this.phoneMic.end();
    this.conversation.reset();
    this.serverEvents.endCall();
    this.call.end();
  }

  private fail(error: string): void {
    this.stop();
    this.setStatus({ error });
  }

  private resetIdle(): void {
    if (this.status.state === "listening") this.idle.reset(this.deps.sessions.getSettings().voiceIdleMinutes);
    else this.idle.clear();
  }

  private setStatus(patch: Partial<VoiceStatus>): void {
    const next = { ...this.status, ...patch };
    const same = (Object.keys(next) as (keyof VoiceStatus)[]).every((key) => next[key] === this.status[key]);
    if (same) return;
    this.status = next;
    this.link.status(this.getStatus());
  }
}
