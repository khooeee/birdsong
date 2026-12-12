import { isRecord } from "../../../shared/isRecord";

// Separate from the WebRTC audio track. Inworld sends short interjections as mono PCM16.
const RATE = 24_000;
const MAX_BYTES = RATE * 2 * 2;

/** Collect one quiet acknowledgment per user turn. Never play a late one over the actual answer. */
export class VoiceBackchannel {
  private listening = false;
  private id = "";
  private readonly pcm = new Uint8Array(MAX_BYTES);
  private size = 0;
  private context?: AudioContext;
  private source?: AudioBufferSourceNode;

  receive(data: unknown): void {
    if (typeof data !== "string") return;
    try {
      const event: unknown = JSON.parse(data);
      if (!isRecord(event)) return;
      switch (event.type) {
        case "input_audio_buffer.speech_started":
          this.listening = true;
          this.size = 0;
          this.id = "";
          return;
        case "output_audio_buffer.started":
          this.source?.stop();
          this.source = undefined;
          break;
        case "input_audio_buffer.speech_stopped":
        case "input_audio_buffer.cleared":
          break;
        case "response.backchannel.audio.delta": {
          const id = event.backchannel_id;
          if (!this.listening || typeof id !== "string" || !id || typeof event.delta !== "string") return;
          if (!this.id) this.id = id;
          if (this.id !== id) return;
          const { read, written } = this.pcm.subarray(this.size).setFromBase64(event.delta);
          this.size += written;
          if (read === event.delta.length) return;
          break;
        }
        case "response.backchannel.audio.done":
          if (!this.listening || !this.id || this.id !== event.backchannel_id) return;
          if (this.size && this.size % 2 === 0) this.play();
          break;
        default:
          return;
      }
    } catch {
      // A bad chunk or unavailable audio device shouldn't disrupt the call.
    }
    this.listening = false;
  }

  close(): void {
    void this.context?.close();
  }

  private play(): void {
    const context = this.context ??= new AudioContext();
    void context.resume().catch(() => undefined);
    const buffer = context.createBuffer(1, this.size / 2, RATE);
    const pcm = new DataView(this.pcm.buffer, 0, this.size);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = pcm.getInt16(i * 2, true) / 32768;
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.start();
    this.source = source;
  }
}
