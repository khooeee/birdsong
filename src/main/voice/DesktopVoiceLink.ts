import type { VoiceConnectionEvent } from "../../shared/voiceConnectionEvent";
import type { VoiceStatus } from "../../shared/voiceStatus";

type Deps = {
  requireSession: (sessionId: string) => void;
  voicedId: () => string | null;
  status: () => VoiceStatus;
  begin: (sessionId: string) => void;
  stop: () => void;
  connect: () => Promise<void>;
  applyMicPaused: (paused: boolean) => void;
  connected: () => boolean;
  markListening: () => void;
  dropped: (reason: string) => unknown;
  audio: (pcm: Uint8Array) => void;
  voiceChanged: () => void;
};

/** The desktop peer: the renderer streams mic PCM to main and plays TTS back. */
export class DesktopVoiceLink {
  constructor(private readonly deps: Deps) {}

  async toggle(sessionId: string): Promise<void> {
    return this.deps.voicedId() === sessionId ? this.deps.stop() : this.start(sessionId);
  }

  async start(sessionId: string): Promise<void> {
    this.deps.requireSession(sessionId);
    this.deps.stop();
    this.deps.begin(sessionId);
    await this.deps.connect();
  }

  /** Only the current peer's button can resume, even if a stale click arrives after a handoff. */
  setMicPaused(sessionId: string, paused: boolean): void {
    const status = this.deps.status();
    if (status.peer !== "desktop" || status.state !== "listening" || status.sessionId !== sessionId) return;
    this.deps.applyMicPaused(paused);
  }

  /** A PCM16 16 kHz mono mic chunk from the renderer's direct voice connection. */
  audio(pcm: Uint8Array | ArrayBuffer): void {
    if (this.deps.status().peer !== "desktop") return;
    this.deps.audio(pcm instanceof Uint8Array ? pcm : new Uint8Array(pcm));
  }

  /** Settings changed the speaking voice: switch a live call now; new calls read settings. */
  voiceChanged(): void {
    if (this.deps.status().state !== "off") this.deps.voiceChanged();
  }

  open(): void {
    const status = this.deps.status();
    if (status.state !== "connecting" || status.peer !== "desktop" || !this.deps.connected()) return;
    this.deps.markListening();
  }

  /** The renderer's peer; ignored while the phone has voice. */
  handleConnection(event: VoiceConnectionEvent): void {
    const status = this.deps.status();
    if (status.peer !== "desktop") return;
    if (event.type === "open") return this.open();
    if (status.state === "off") return;
    const reason = event.type === "failed" ? event.error : event.type === "ready" ? "The window reloaded." : "The connection closed.";
    void this.deps.dropped(reason);
  }
}
