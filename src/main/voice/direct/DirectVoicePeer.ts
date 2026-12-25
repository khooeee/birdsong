import type { VoiceCommand } from "../../../shared/voiceCommand";
import type { VoiceDirectPlay } from "../../../shared/voiceDirectPlay";
import type { VoiceStatus } from "../../../shared/voiceStatus";
import type { SessionManager } from "../../sessions/SessionManager";
import type { VoicePreferencesStore } from "../memory/VoicePreferencesStore";
import type { VoiceRendererLink } from "../VoiceRendererLink";
import { DirectObserver } from "./DirectObserver";
import { DirectVoiceCall } from "./DirectVoiceCall";
import type { SpeakerEcho } from "./SpeakerEcho";

type Deps = {
  sessions: SessionManager;
  preferences: VoicePreferencesStore;
  /** The session voice is on, or null while it is off. */
  voicedId: () => string | null;
  link: VoiceRendererLink;
  setStatus: (patch: Partial<VoiceStatus>) => void;
  setActivity: (activity: VoiceStatus["activity"]) => void;
  resetIdle: () => void;
  /** The user asked by voice to stop listening. */
  pauseMic: () => void;
  onFatal: (message: string) => void;
};

/**
 * A direct voice call: owns the STT/TTS pipeline and its session observer. The desktop peer
 * streams mic PCM from the renderer and plays TTS there; a phone does both over its socket,
 * attached later with `setPlaySink`.
 */
export class DirectVoicePeer {
  private call: DirectVoiceCall | null = null;
  readonly observer: DirectObserver;
  private playSink: ((event: VoiceDirectPlay) => void) | null = null;

  constructor(private readonly deps: Deps) {
    this.observer = new DirectObserver(deps.sessions, deps.voicedId, () => this.call);
  }

  get active(): boolean {
    return this.call?.started ?? false;
  }

  /** Desktop: open STT, tell the renderer to stream its mic, and play TTS back to it. */
  connectDesktop(micPaused: boolean): Promise<void> {
    return this.start({ type: "direct", micPaused }, (event) => this.deps.link.play(event));
  }

  /** Phone: open STT; its socket attaches as the play sink once it finishes connecting. */
  connectPhone(): Promise<void> {
    return this.start(undefined, null);
  }

  /** Where TTS events go: the renderer for desktop, the phone's socket while it's attached. */
  setPlaySink(sink: ((event: VoiceDirectPlay) => void) | null, ackGain = 1, echo?: SpeakerEcho): void {
    this.playSink = sink;
    if (this.call) {
      this.call.ackGain = ackGain;
      this.call.echo = echo;
    }
  }

  private async start(
    command: VoiceCommand | undefined,
    sink: ((event: VoiceDirectPlay) => void) | null,
  ): Promise<void> {
    this.stop();
    this.playSink = sink;
    this.deps.setStatus({ state: "connecting", activity: "idle", error: null });
    const call = new DirectVoiceCall({
      sessions: this.deps.sessions,
      preferences: this.deps.preferences,
      voicedId: this.deps.voicedId,
      emitPlay: (event) => this.playSink?.(event),
      setActivity: this.deps.setActivity,
      resetIdle: this.deps.resetIdle,
      pauseMic: this.deps.pauseMic,
      onFatal: this.deps.onFatal,
    });
    this.call = call;
    try {
      await call.start(command !== undefined);
    } catch (error) {
      if (this.call !== call) return;
      this.stop();
      throw error;
    }
    if (command && this.call === call && this.playSink === sink) this.deps.link.command(command);
  }

  /** A PCM16 16 kHz mono mic chunk from the peer. */
  audio(pcm: Uint8Array): void {
    this.call?.audio(pcm);
  }

  /** Read out what the session was already waiting for when the call started. */
  askPending(): void {
    this.call?.askPending();
  }

  /** Skip the rest of what is being spoken; the call goes on. */
  interrupt(): void {
    this.call?.interrupt();
  }

  stop(): void {
    this.call?.stop();
    this.call = null;
    this.playSink = null;
  }
}
