import type { VoiceDirectPlay } from "../../../shared/voiceDirectPlay";

/** Samples per IPC chunk: 100 ms of 16 kHz mono. */
const CHUNK_SAMPLES = 1600;
/** TTS arrives as PCM16 mono at this rate. */
const PLAY_RATE = 24_000;

const WORKLET = `
class BirdsongPcm extends AudioWorkletProcessor {
  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (channel && channel.length) this.port.postMessage(channel.slice(0));
    return true;
  }
}
registerProcessor("birdsong-pcm", BirdsongPcm);
`;

/** Float32 samples → 16-bit PCM bytes. */
function toPcm16(samples: Float32Array): ArrayBuffer {
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]!));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out.buffer;
}

/**
 * Desktop direct voice's audio peer: mic PCM16 up to main's speech-to-text, TTS PCM down to the
 * speakers. No WebRTC — main owns both Inworld connections.
 */
export class DirectVoiceConnection {
  private mic: MediaStream | null = null;
  private micContext: AudioContext | null = null;
  private node: AudioWorkletNode | null = null;
  private pending: Float32Array[] = [];
  private pendingLength = 0;
  private playContext: AudioContext | null = null;
  private nextPlayAt = 0;
  private sources = new Set<AudioBufferSourceNode>();
  private generation = 0;

  async connect(micPaused: boolean): Promise<void> {
    this.disconnect();
    const generation = this.generation;
    const current = () => generation === this.generation;
    try {
      const mic = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      if (!current()) {
        mic.getTracks().forEach((track) => track.stop());
        return;
      }
      this.mic = mic;
      mic.getAudioTracks()[0]!.enabled = !micPaused;

      const context = new AudioContext({ sampleRate: 16_000 });
      this.micContext = context;
      const url = URL.createObjectURL(new Blob([WORKLET], { type: "application/javascript" }));
      await context.audioWorklet.addModule(url);
      URL.revokeObjectURL(url);
      if (!current()) return;
      const source = context.createMediaStreamSource(mic);
      const node = new AudioWorkletNode(context, "birdsong-pcm");
      this.node = node;
      node.port.onmessage = (event: MessageEvent<Float32Array>) => this.onSamples(event.data);
      source.connect(node);
      // Pull the worklet without playing the mic back: a muted gain keeps it in the graph.
      const mute = context.createGain();
      mute.gain.value = 0;
      node.connect(mute);
      mute.connect(context.destination);
      window.birdsong.voiceConnection({ type: "open" });
    } catch (error) {
      if (current()) {
        this.disconnect();
        window.birdsong.voiceConnection({ type: "failed", error: error instanceof Error ? error.message : String(error) });
      }
    }
  }

  disconnect(): void {
    this.generation += 1;
    this.node?.disconnect();
    this.node = null;
    this.micContext?.close().catch(() => undefined);
    this.micContext = null;
    this.mic?.getTracks().forEach((track) => track.stop());
    this.mic = null;
    this.pending = [];
    this.pendingLength = 0;
    this.stopPlayback();
    this.playContext?.close().catch(() => undefined);
    this.playContext = null;
    this.nextPlayAt = 0;
  }

  setPaused(paused: boolean): void {
    for (const track of this.mic?.getAudioTracks() ?? []) track.enabled = !paused;
  }

  /** Main → renderer TTS audio and barge-in. */
  handlePlay(event: VoiceDirectPlay): void {
    if (event.type === "stop") return this.stopPlayback();
    if (event.type === "start" || event.type === "end") return;
    this.playChunk(event.pcm);
  }

  private onSamples(chunk: Float32Array): void {
    this.pending.push(chunk);
    this.pendingLength += chunk.length;
    if (this.pendingLength < CHUNK_SAMPLES) return;
    const merged = new Float32Array(this.pendingLength);
    let offset = 0;
    for (const part of this.pending) {
      merged.set(part, offset);
      offset += part.length;
    }
    this.pending = [];
    this.pendingLength = 0;
    window.birdsong.voiceDirectAudio(toPcm16(merged));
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
