import type { VoiceDirectPlay } from "../../../shared/voiceDirectPlay";
import type { VoiceStatus } from "../../../shared/voiceStatus";
import type { SessionManager } from "../../sessions/SessionManager";
import type { VoicePreferencesStore } from "../memory/VoicePreferencesStore";
import { VoiceChat } from "../VoiceChat";
import type { VoiceRendererLink } from "../VoiceRendererLink";
import { DirectObserver } from "./DirectObserver";
import { DirectVoiceCall } from "./DirectVoiceCall";

type Deps = {
  sessions: SessionManager;
  preferences: VoicePreferencesStore;
  /** The session voice is on, or null while it is off. */
  voicedId: () => string | null;
  link: VoiceRendererLink;
  setStatus: (patch: Partial<VoiceStatus>) => void;
  setActivity: (activity: VoiceStatus["activity"]) => void;
  resetIdle: () => void;
  onFatal: (message: string) => void;
};

/**
 * The desktop's direct voice call: owns the STT/TTS pipeline and its session observer. VoiceAgent
 * delegates to it while the peer is the desktop; the phone keeps the realtime agent.
 */
export class DirectVoicePeer {
  private call: DirectVoiceCall | null = null;
  observer: DirectObserver | null = null;

  constructor(private readonly deps: Deps) {}

  get active(): boolean {
    return this.call !== null;
  }

  /** Open STT and hand the renderer the "direct" command; it reports "open" once its mic streams. */
  async connect(micPaused: boolean): Promise<void> {
    this.stop();
    this.deps.setStatus({ state: "connecting", activity: "idle", error: null });
    const chat = new VoiceChat(this.deps.sessions, this.deps.voicedId);
    const call = new DirectVoiceCall({
      sessions: this.deps.sessions,
      preferences: this.deps.preferences,
      chat,
      voicedId: this.deps.voicedId,
      emitPlay: (event: VoiceDirectPlay) => this.deps.link.play(event),
      setActivity: this.deps.setActivity,
      resetIdle: this.deps.resetIdle,
      onFatal: this.deps.onFatal,
    });
    this.call = call;
    this.observer = new DirectObserver(this.deps.sessions, this.deps.voicedId, call);
    try {
      await call.start();
    } catch (error) {
      call.stop();
      this.call = null;
      this.observer = null;
      throw error;
    }
    this.deps.link.command({ type: "direct", micPaused });
  }

  /** A PCM16 16 kHz mono mic chunk from the renderer. */
  audio(pcm: Uint8Array): void {
    this.call?.audio(pcm);
  }

  stop(): void {
    this.call?.stop();
    this.call = null;
    this.observer = null;
  }
}
