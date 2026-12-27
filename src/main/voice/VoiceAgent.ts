import type { BrowserWindow } from "electron";
import { errorMessage } from "../../shared/errorMessage";
import type { VoiceConnectionEvent } from "../../shared/voiceConnectionEvent";
import { voiceOff } from "../../shared/voiceOff";
import type { VoiceStatus } from "../../shared/voiceStatus";
import type { SessionManager } from "../sessions/SessionManager";
import type { SessionObserver } from "../sessions/SessionObserver";
import { voicePreferencesPath } from "../storage/userDataPaths";
import { DesktopVoiceLink } from "./DesktopVoiceLink";
import { DirectVoicePeer } from "./direct/DirectVoicePeer";
import type { MicHolder } from "./MicHolder";
import { VoicePreferencesStore } from "./memory/VoicePreferencesStore";
import { VoiceRendererLink } from "./VoiceRendererLink";
import { VoiceSessionBinding } from "./VoiceSessionBinding";
import type { VoiceChannel } from "./VoiceChannel";
import { VoiceIdleTimer } from "./VoiceIdleTimer";
import { PhoneVoiceLink, type PhoneVoiceParams } from "./PhoneVoiceLink";
import { VoiceReconnect } from "./VoiceReconnect";

type Deps = {
  sessions: SessionManager;
  getWindow: () => BrowserWindow | null;
  /** Shared with the windows that show other computers. */
  mic: MicHolder;
};

const PHONE_WAIT_MINUTES = 1;

/** One session uses the same speech pipeline whether the mic is on desktop, iOS or Daylight. */
export class VoiceAgent {
  readonly observer: SessionObserver;
  readonly preferences = new VoicePreferencesStore(voicePreferencesPath);
  private status: VoiceStatus = voiceOff;
  private readonly link: VoiceRendererLink;
  private readonly binding: VoiceSessionBinding;
  private readonly idle = new VoiceIdleTimer(() => this.stop());
  private readonly phoneWait = new VoiceIdleTimer(() => {
    if (this.status.peer === "phone" && this.status.state === "connecting") this.fail("Lost the connection to the other device.");
  });
  /** Desktop and phone voice: transcripts go straight to the session, replies come back as speech. */
  private readonly directPeer: DirectVoicePeer;
  /** A phone's direct voice call over `/voice/phone`. */
  private readonly phoneVoice: PhoneVoiceLink;
  /** The desktop peer: renderer mic PCM up, TTS PCM down. */
  private readonly desktopVoice: DesktopVoiceLink;
  private readonly reconnect: VoiceReconnect;

  constructor(private readonly deps: Deps) {
    this.link = new VoiceRendererLink(deps.getWindow);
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
      pauseMic: () => {
        if (this.status.peer === "phone") this.phoneVoice.pauseMic();
        else this.setMicPaused(true);
      },
      onFatal: (message) => {
        // A phone call can't retry from main; its socket resume handles drops, a fatal ends it.
        if (this.status.peer === "phone") this.fail(message);
        else void this.reconnect.dropped(message);
      },
    });
    this.observer = this.directPeer.observer;
    this.phoneVoice = new PhoneVoiceLink({
      ...this.linkBase("phone"),
      takeFromDesktop: () => this.link.command({ type: "disconnect" }),
      fail: (message) => this.fail(message),
      setStatus: (patch) => this.setStatus(patch),
      phoneWaitReset: () => this.phoneWait.reset(PHONE_WAIT_MINUTES),
      directPeer: this.directPeer,
    });
    const connectDesktop = () =>
      this.directPeer.connectDesktop(this.status.micPaused).catch((error) => this.fail(errorMessage(error)));
    this.desktopVoice = new DesktopVoiceLink({
      ...this.linkBase("desktop"),
      connect: connectDesktop,
      applyMicPaused: (paused) => this.setMicPaused(paused),
      dropped: (reason) => void this.reconnect.dropped(reason),
      audio: (pcm) => this.directPeer.audio(pcm),
    });
    this.reconnect = new VoiceReconnect({
      endCall: () => this.directPeer.stop(),
      disconnect: () => this.link.command({ type: "disconnect" }),
      setStatus: (state) => this.setStatus({ state, activity: "idle" }),
      pending: () => this.status.state === "connecting" && this.status.peer === "desktop",
      connect: connectDesktop,
      fail: (reason) => this.fail(reason),
    });
    this.binding = new VoiceSessionBinding(deps.sessions, {
      onClosed: () => this.stop(),
      onRenamed: (session) => this.setStatus({ sessionTitle: session.title }),
      // A phone's call follows the session open on the phone instead.
      onOtherOpened: (sessionId) => {
        if (this.status.peer === "desktop") void this.desktopVoice.move(sessionId);
      },
    });
  }

  private linkBase(peer: VoiceStatus["peer"]) {
    return {
      requireSession: (sessionId: string) => this.binding.require(sessionId),
      voicedId: () => this.voicedId(),
      status: () => this.getStatus(),
      begin: (sessionId: string) => this.begin(peer, sessionId),
      stop: () => this.stop(),
      markListening: () => this.markListening(peer),
    };
  }

  getStatus(): VoiceStatus { return { ...this.status }; }

  toggle(sessionId: string): Promise<void> { return this.desktopVoice.toggle(sessionId); }

  /** Only the current peer's button can resume, even if a stale click arrives after a handoff. */
  setDesktopMicPaused(sessionId: string, paused: boolean): void { this.desktopVoice.setMicPaused(sessionId, paused); }

  private setMicPaused(paused: boolean): void {
    if (this.status.micPaused === paused) return;
    if (this.status.peer === "desktop") this.link.command({ type: "mic", paused });
    this.setStatus({ micPaused: paused });
    this.resetIdle();
  }

  stopPhone(): void {
    if (this.status.peer === "phone") this.stop();
  }

  /** The window with the mic closed, or another one took the mic. */
  readonly stopDesktop = (): void => {
    if (this.status.peer === "desktop") this.stop();
  };

  stop(): void {
    if (this.status.state === "off") return;
    this.phoneVoice.end();
    if (this.status.peer === "desktop") this.link.command({ type: "disconnect" });
    this.directPeer.stop();
    this.phoneWait.clear();
    this.idle.clear();
    this.setStatus({ state: "off", activity: "idle", error: null, micPaused: false });
    this.binding.clear();
  }

  /** A PCM16 16 kHz mono mic chunk from the desktop renderer's direct voice connection. */
  directAudio(pcm: Uint8Array | ArrayBuffer): void { this.desktopVoice.audio(pcm); }

  private markListening(peer: VoiceStatus["peer"]): void {
    if (this.status.state !== "connecting" || this.status.peer !== peer || !this.directPeer.active) return;
    if (peer === "desktop") this.reconnect.openedOnce();
    this.phoneWait.clear();
    this.setStatus({ state: "listening", activity: "idle" });
    this.resetIdle();
  }

  /** The renderer's peer; ignored while the phone has voice. */
  handleConnection(event: VoiceConnectionEvent): void { this.desktopVoice.handleConnection(event); }

  private begin(peer: VoiceStatus["peer"], sessionId: string): void {
    this.binding.set(sessionId);
    if (peer === "desktop") this.deps.mic.take(this.stopDesktop);
    this.reconnect.begin();
    this.setStatus({ peer, sessionId, sessionTitle: this.binding.require(sessionId).title });
  }

  /** The session voice is on, or null while it is off. */
  private voicedId(): string | null {
    return this.status.state === "off" ? null : this.status.sessionId;
  }

  /** A phone's `/voice/phone` socket or the CoreS3's Bluetooth link; it starts or resumes the direct call itself. */
  phoneSocket(channel: VoiceChannel, params: PhoneVoiceParams): void { void this.phoneVoice.attach(channel, params); }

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
