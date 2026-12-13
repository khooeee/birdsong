/** Samples per IPC chunk: 100 ms of 16 kHz mono. */
const CHUNK_SAMPLES = 1600;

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
 * Workaround: Electron fails to load AudioWorklet module scripts from blob: URLs ("a dependency or
 * cross-origin script failed to load"), so mic capture taps the graph with the deprecated
 * ScriptProcessorNode instead, which needs no module fetch. Remove once Electron loads blob worklets.
 */
export class MicPcmCaptureWorkaround {
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private pending: Float32Array[] = [];
  private pendingLength = 0;
  private generation = 0;

  /** Open the mic and stream 100 ms PCM16 chunks to `onChunk`; resolves once the graph is live. */
  async start(micPaused: boolean, onChunk: (pcm: ArrayBuffer) => void): Promise<void> {
    this.stop();
    const generation = this.generation;
    const current = () => generation === this.generation;
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    if (!current()) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    this.stream = stream;
    stream.getAudioTracks()[0]!.enabled = !micPaused;

    const context = new AudioContext({ sampleRate: 16_000 });
    this.context = context;
    if (context.state === "suspended") void context.resume();
    const source = context.createMediaStreamSource(stream);
    const processor = context.createScriptProcessor(2048, 1, 1);
    processor.onaudioprocess = (event) => {
      // One input channel: the graph downmixes the mic to mono for us.
      this.onSamples(event.inputBuffer.getChannelData(0).slice(0), onChunk);
    };
    // Pull the processor without playing the mic back: a muted gain keeps it in the graph.
    const mute = context.createGain();
    mute.gain.value = 0;
    source.connect(processor);
    processor.connect(mute);
    mute.connect(context.destination);
  }

  stop(): void {
    this.generation += 1;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.context?.close().catch(() => undefined);
    this.context = null;
    this.pending = [];
    this.pendingLength = 0;
  }

  setPaused(paused: boolean): void {
    for (const track of this.stream?.getAudioTracks() ?? []) track.enabled = !paused;
  }

  private onSamples(chunk: Float32Array, onChunk: (pcm: ArrayBuffer) => void): void {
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
    onChunk(toPcm16(merged));
  }
}
