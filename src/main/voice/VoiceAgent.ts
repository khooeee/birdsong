import type { BrowserWindow } from "electron";
import type { WebSocket } from "ws";
import { errorMessage } from "../../shared/errorMessage";
import type { VoiceConnectionEvent } from "../../shared/voiceConnectionEvent";
import { voiceOff } from "../../shared/voiceOff";
import type { VoiceStatus } from "../../shared/voiceStatus";
import type { SessionManager } from "../sessions/SessionManager";
import type { SessionObserver } from "../sessions/SessionObserver";
import { voicePreferencesPath } from "../storage/userDataPaths";
import { DesktopVoiceLink } from "./DesktopVoiceLink";
import { DirectVoicePeer } from "./direct/DirectVoicePeer";
import { VoicePreferencesStore } from "./memory/VoicePreferencesStore";
import { answerToolCall } from "./answerToolCall";
import { createVoiceTools } from "./createVoiceTools";
import { CurrentVoiceCall } from "./CurrentVoiceCall";
import { PhoneMic } from "./PhoneMic";
import { PhoneRealtimeLink, type VoicePeer } from "./PhoneRealtimeLink";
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
import { PhoneVoiceLink, type PhoneVoiceParams } from "./PhoneVoiceLink";
import { VoiceReconnect } from "./VoiceReconnect";

type Deps = {
  sessions: SessionManager;
  getWindow: () => BrowserWindow | null;
};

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
  /** Desktop and phone voice: transcripts go straight to the session, replies come back as speech. */
  private readonly directPeer: DirectVoicePeer;
  /** A phone's direct voice call over `/voice/phone`. */
  private readonly phoneVoice: PhoneVoiceLink;
  /** A phone's realtime call for app versions that predate direct voice. */
  private readonly phoneRealtime: PhoneRealtimeLink;
  /** The desktop peer: renderer mic PCM up, TTS PCM down. */
  private readonly desktopVoice: DesktopVoiceLink;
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
        this.phoneVoice.activity(activity);
      },
      resetIdle: () => this.resetIdle(),
      onFatal: (message) => {
        // A phone call can't retry from main; its socket resume handles drops, a fatal ends it.
        if (this.status.peer === "phone") this.fail(message);
        else void this.reconnect.dropped(message);
      },
    });
    this.observer = new VoiceObserverRouter(this.announcer, () => this.directPeer.observer);
    const phoneDeps = this.linkBase("phone");
    this.phoneVoice = new PhoneVoiceLink({
      ...phoneDeps,
      open: () => this.open("phone"),
      directPeer: () => this.directPeer,
    });
    this.phoneRealtime = new PhoneRealtimeLink({
      ...phoneDeps,
      sessions: deps.sessions,
      key: () => this.key,
      setKey: (key) => {
        this.key = key;
      },
      phoneMicStart: () => this.phoneMic.start(),
      directActive: () => this.directPeer.active,
      openSettings: () => this.link.openSettings(),
      connectCall: (key, offer, session, events) => this.messages.connect(key, offer, session, events),
      serverEvents: () => this.serverEvents,
    });
    this.desktopVoice = new DesktopVoiceLink({
      ...this.linkBase("desktop"),
      connect: () =>
        this.directPeer.connectDesktop(this.status.micPaused).catch((error) => this.fail(errorMessage(error))),
      applyMicPaused: (paused) => this.setMicPaused(paused),
      connected: () => this.directPeer.active || !!this.call.current,
      markListening: () => this.markListening(),
      dropped: (reason) => void this.reconnect.dropped(reason),
      audio: (pcm) => this.directPeer.audio(pcm),
      voiceChanged: () => this.messages.voiceChanged(),
    });
    this.reconnect = new VoiceReconnect({
      endCall: () => this.endCall(),
      disconnect: () => this.link.command({ type: "disconnect" }),
      setStatus: (state) => this.setStatus({ state, activity: "idle" }),
      pending: () => this.status.state === "connecting" && this.status.peer === "desktop",
      connect: () =>
        this.directPeer.connectDesktop(this.status.micPaused).catch((error) => this.fail(errorMessage(error))),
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

  /** The deps every peer transport shares: session state, lifecycle and status. */
  private linkBase(peer: VoicePeer) {
    return {
      requireSession: (sessionId: string) => this.binding.require(sessionId),
      voicedId: () => this.voicedId(),
      status: () => this.getStatus(),
      begin: (sessionId: string) => this.begin(peer, sessionId),
      takeFromDesktop: () => this.link.command({ type: "disconnect" }),
      endCall: () => this.endCall(),
      stop: () => this.stop(),
      fail: (message: string) => this.fail(message),
      setStatus: (patch: Partial<VoiceStatus>) => this.setStatus(patch),
      phoneWaitReset: () => this.phoneWait.reset(PHONE_WAIT_MINUTES),
    };
  }

  getStatus(): VoiceStatus { return { ...this.status }; }

  toggle(sessionId: string): Promise<void> { return this.desktopVoice.toggle(sessionId); }

  start(sessionId: string): Promise<void> { return this.desktopVoice.start(sessionId); }

  /** Only the current peer's button can resume, even if a stale click arrives after a handoff. */
  setDesktopMicPaused(sessionId: string, paused: boolean): void { this.desktopVoice.setMicPaused(sessionId, paused); }

  private setMicPaused(paused: boolean): void {
    if (this.status.micPaused === paused) return;
    if (this.status.peer === "desktop") this.link.command({ type: "mic", paused });
    this.setStatus({ micPaused: paused });
    if (paused) this.serverEvents.pauseInput();
    this.resetIdle();
  }

  /** Older apps' realtime path; refuses a reconnect if voice stopped or moved meanwhile. */
  startPhone(sessionId: string, resume: boolean, paused?: boolean): Promise<RTCIceServer[] | null> { return this.phoneRealtime.start(sessionId, resume, paused); }

  stopPhone(): void { this.phoneRealtime.stopPhone(); }

  stop(): void {
    if (this.status.state === "off") return;
    this.phoneVoice.end();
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
  answer(offer: string, peer: VoicePeer): Promise<string> { return this.phoneRealtime.answer(offer, peer); }

  /** A PCM16 16 kHz mono mic chunk from the desktop renderer's direct voice connection. */
  directAudio(pcm: Uint8Array | ArrayBuffer): void { this.desktopVoice.audio(pcm); }

  /** Settings changed the speaking voice: switch a live call now (desktop or phone); new calls read settings. */
  voiceChanged(): void { this.desktopVoice.voiceChanged(); }

  open(peer: VoicePeer): void {
    if (peer === "desktop") return this.desktopVoice.open();
    const connected = this.directPeer.active || !!this.call.current;
    if (this.status.state !== "connecting" || this.status.peer !== peer || !connected) return;
    this.markListening();
  }

  /** The call's media is up: listening, idle timer and notices start. */
  private markListening(): void {
    this.reconnect.openedOnce();
    this.phoneWait.clear();
    // The sideband may already have reported a rejected session.update.
    this.setStatus({ state: "listening", activity: "idle" });
    this.resetIdle();
    this.notices.poke();
  }

  /** The renderer's peer; ignored while the phone has voice. */
  handleConnection(event: VoiceConnectionEvent): void { this.desktopVoice.handleConnection(event); }

  private begin(peer: VoicePeer, sessionId: string): void {
    this.binding.set(sessionId);
    this.reconnect.begin();
    this.setStatus({ peer, sessionId, sessionTitle: this.binding.require(sessionId).title });
  }

  /** The session voice is on, or null while it is off. */
  private voicedId(): string | null {
    return this.status.state === "off" ? null : this.status.sessionId;
  }

  /** The phone's upgraded `/voice/phone` socket; it starts or resumes the direct call itself. */
  phoneSocket(ws: WebSocket, params: PhoneVoiceParams): void { void this.phoneVoice.attach(ws, params); }

  /** The sideband is gone: the desktop reconnects; the phone resumes by itself once it can. */
  private callEnded(reason: string): void {
    if (this.status.state === "off") return;
    if (this.status.peer === "desktop") return void this.reconnect.dropped(reason);
    this.phoneRealtime.callEnded();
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
