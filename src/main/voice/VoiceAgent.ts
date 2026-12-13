import type { BrowserWindow } from "electron";
import { errorMessage } from "../../shared/errorMessage";
import type { VoiceConnectionEvent } from "../../shared/voiceConnectionEvent";
import { voiceOff } from "../../shared/voiceOff";
import type { VoiceStatus } from "../../shared/voiceStatus";
import type { SessionManager } from "../sessions/SessionManager";
import type { SessionObserver } from "../sessions/SessionObserver";
import { voicePreferencesPath } from "../storage/userDataPaths";
import { DirectVoicePeer } from "./direct/DirectVoicePeer";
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
import { VoiceObserverRouter } from "./VoiceObserverRouter";
import { VoiceRendererLink } from "./VoiceRendererLink";
import { VoiceServerEvents } from "./VoiceServerEvents";
import { VoiceSessionBinding } from "./VoiceSessionBinding";
import { VoiceIdleTimer } from "./VoiceIdleTimer";
import { VoiceNotices } from "./VoiceNotices";
import { VoiceReconnect } from "./VoiceReconnect";

type Deps = {
  sessions: SessionManager;
  getWindow: () => BrowserWindow | null;
};
type VoicePeer = VoiceStatus["peer"];

const PHONE_WAIT_MINUTES = 1;

/** Owns voice for one session: direct STT/TTS on the desktop, the realtime agent on phones. */
export class VoiceAgent {
  readonly observer: SessionObserver;
  readonly preferences = new VoicePreferencesStore(voicePreferencesPath);
  private readonly announcer: VoiceAnnouncer;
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
  /** Desktop voice: transcripts go straight to the session, replies come back as speech. */
  private readonly directPeer: DirectVoicePeer;
  private readonly reconnect: VoiceReconnect;

  constructor(private readonly deps: Deps) {
    this.link = new VoiceRendererLink(deps.getWindow);
    this.conversation = new VoiceConversation(new VoiceChat(deps.sessions, () => this.voicedId()));
    this.messages = new VoiceCallMessages(this.call, this.conversation, deps.sessions, this.preferences);
    this.notices = new VoiceNotices(
      () => this.status.state !== "off",
      (quietMs) => this.status.state === "listening" && !!this.call.current?.connected && this.conversation.isQuiet(quietMs),
      (text, requestId) => this.messages.notice(text, requestId),
    );
    this.announcer = new VoiceAnnouncer(deps.sessions, this.notices, () => this.voicedId());
    this.directPeer = new DirectVoicePeer({
      sessions: deps.sessions,
      preferences: this.preferences,
      voicedId: () => this.voicedId(),
      link: this.link,
      setStatus: (patch) => this.setStatus(patch),
      setActivity: (activity) => {
        if (this.status.state === "listening") this.setStatus({ activity });
      },
      resetIdle: () => this.resetIdle(),
      onFatal: (message) => void this.reconnect.dropped(message),
    });
    this.observer = new VoiceObserverRouter(this.announcer, () => this.directPeer.observer);
    this.reconnect = new VoiceReconnect({
      endCall: () => this.endCall(),
      disconnect: () => this.link.command({ type: "disconnect" }),
      setStatus: (state) => this.setStatus({ state, activity: "idle" }),
      pending: () => this.status.state === "connecting" && this.status.peer === "desktop",
      connect: () => this.connect(),
      fail: (reason) => this.fail(reason),
    });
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
    return this.voicedId() === sessionId ? this.stop() : this.start(sessionId);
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
      // Key, mic access and ICE servers for the phone's realtime call; null if voice stopped meanwhile.
      this.endCall();
      this.setStatus({ state: "connecting", activity: "idle", error: null });
      if (!this.deps.sessions.getSettings().voiceModel?.trim()) throw new Error("Enter a model in Settings → Voice.");
      const { key, iceServers } = await prepareVoiceCall(false, () => this.link.openSettings());
      if (this.status.state !== "connecting") return null;
      this.key = key;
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
    if (!key || this.status.state !== "connecting" || this.status.peer !== peer || this.directPeer.active) {
      throw new Error("Voice is not connecting.");
    }
    const session = this.binding.require(this.status.sessionId ?? "");
    return this.messages.connect(key, offer, session, this.serverEvents);
  }

  /** A PCM16 16 kHz mono mic chunk from the desktop renderer's direct voice connection. */
  directAudio(pcm: Uint8Array | ArrayBuffer): void {
    if (this.status.peer !== "desktop") return;
    this.directPeer.audio(pcm instanceof Uint8Array ? pcm : new Uint8Array(pcm));
  }

  /** Settings changed the speaking voice: switch a live call now (desktop or phone); new calls read settings. */
  voiceChanged(): void {
    if (this.status.state !== "off") this.messages.voiceChanged();
  }

  open(peer: VoicePeer): void {
    const connected = peer === "desktop" ? this.directPeer.active : !!this.call.current;
    if (this.status.state !== "connecting" || this.status.peer !== peer || !connected) return;
    this.reconnect.openedOnce();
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
    void this.reconnect.dropped(reason);
  }

  private begin(peer: VoicePeer, sessionId: string): void {
    this.binding.set(sessionId);
    this.reconnect.begin();
    this.setStatus({ peer, sessionId, sessionTitle: this.binding.require(sessionId).title });
  }

  /** The session voice is on, or null while it is off. */
  private voicedId(): string | null {
    return this.status.state === "off" ? null : this.status.sessionId;
  }

  /** Desktop voice skips the realtime agent: the renderer streams mic PCM to main's STT. */
  private async connect(): Promise<void> {
    try {
      await this.directPeer.connect(this.status.micPaused);
    } catch (error) {
      this.fail(errorMessage(error));
    }
  }

  /** The sideband is gone: the desktop reconnects; the phone resumes by itself once it can. */
  private callEnded(reason: string): void {
    if (this.status.state === "off") return;
    if (this.status.peer === "desktop") return void this.reconnect.dropped(reason);
    this.endCall();
    this.setStatus({ state: "connecting", activity: "idle" });
    this.phoneWait.reset(PHONE_WAIT_MINUTES);
  }

  private endCall(): void {
    this.phoneMic.end();
    this.directPeer.stop();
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
