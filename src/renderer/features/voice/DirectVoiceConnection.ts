import { errorMessage } from "../../../shared/errorMessage";
import type { VoiceDirectPlay } from "../../../shared/voiceDirectPlay";
import { MicPcmCaptureWorkaround } from "./MicPcmCaptureWorkaround";

/** TTS arrives as PCM16 mono at this rate. */
const PLAY_RATE = 24_000;

/**
 * Desktop direct voice's audio peer: mic PCM16 up to main's speech-to-text, TTS PCM down to the
 * speakers. Main owns both Inworld connections.
 */
export class DirectVoiceConnection {
  private readonly mic = new MicPcmCaptureWorkaround();
  private playContext: AudioContext | null = null;
  private nextPlayAt = 0;
  private sources = new Set<AudioBufferSourceNode>();
  private generation = 0;

  async connect(micPaused: boolean): Promise<void> {
    this.disconnect();
    const generation = this.generation;
    const current = () => generation === this.generation;
    try {
      await this.mic.start(micPaused, (pcm) => window.birdsong.voiceDirectAudio(pcm));
      if (!current()) {
        this.mic.stop();
        return;
      }
      window.birdsong.voiceConnection({ type: "open" });
    } catch (error) {
      if (current()) {
        window.birdsong.voiceConnection({ type: "failed", error: errorMessage(error) });
      }
    }
  }

  disconnect(): void {
    this.generation += 1;
    this.mic.stop();
    this.stopPlayback();
    this.playContext?.close().catch(() => undefined);
    this.playContext = null;
    this.nextPlayAt = 0;
  }

  setPaused(paused: boolean): void {
    this.mic.setPaused(paused);
  }

  /** Main → renderer TTS audio and barge-in. */
  handlePlay(event: VoiceDirectPlay): void {
    if (event.type === "stop") return this.stopPlayback();
    if (event.type === "start" || event.type === "end") return;
    this.playChunk(event.pcm);
  }

  private playChunk(pcm: Uint8Array): void {
    const context = this.playContext ?? (this.playContext = new AudioContext());
    if (context.state === "suspended") void context.resume();
    const samples = pcm.byteLength / 2;
    if (!samples) return;
    const buffer = context.createBuffer(1, samples, PLAY_RATE);
    const channel = buffer.getChannelData(0);
    const view = new DataView(pcm.buffer, pcm.byteOffset, pcm.byteLength);
    for (let i = 0; i < samples; i++) channel[i] = view.getInt16(i * 2, true) / 0x8000;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    const at = Math.max(this.nextPlayAt, context.currentTime);
    source.start(at);
    this.nextPlayAt = at + buffer.duration;
    this.sources.add(source);
    source.onended = () => this.sources.delete(source);
  }

  private stopPlayback(): void {
    for (const source of this.sources) {
      try {
        source.stop();
      } catch {
        // Already ended.
      }
    }
    this.sources.clear();
    this.nextPlayAt = 0;
  }
}
