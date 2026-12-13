import type { VoiceDirectPlay } from "../../../shared/voiceDirectPlay";
import { inworldRequest } from "../inworldRequest";
import { VOICE_TTS_MODEL } from "../voiceTtsModel";

/** Streaming TTS takes at most 4,000 UTF-16 code units per request. */
const MAX_CHUNK = 3800;

/** Split on sentence boundaries so a long reply keeps its phrasing. */
function chunks(text: string): string[] {
  const out: string[] = [];
  let rest = text.trim();
  while (rest.length > MAX_CHUNK) {
    const window = rest.slice(0, MAX_CHUNK);
    const cut = Math.max(window.lastIndexOf(". "), window.lastIndexOf("! "), window.lastIndexOf("? "), window.lastIndexOf("\n"));
    const at = cut > MAX_CHUNK / 2 ? cut + 1 : MAX_CHUNK;
    out.push(rest.slice(0, at).trim());
    rest = rest.slice(at).trim();
  }
  if (rest) out.push(rest);
  return out;
}

type Deps = {
  key: () => string | null;
  voiceId: () => string;
  emit: (event: VoiceDirectPlay) => void;
};

/**
 * Direct voice's voice: text to Inworld's streaming TTS, PCM chunks to the renderer. Utterances play
 * in order; `stop` aborts the fetch and cuts playback for barge-in.
 */
export class DirectSpeaker {
  private tail: Promise<void> = Promise.resolve();
  private active = 0;
  private abort?: AbortController;
  private generation = 0;
  /** Emitted audio as {emit time, duration ms}; the renderer plays it back in realtime. */
  private windows: Array<{ at: number; ms: number }> = [];

  constructor(private readonly deps: Deps) {}

  /** When the queued audio should fall silent; synthesis can finish long before playback does. */
  get playbackEnd(): number {
    let end = 0;
    for (const { at, ms } of this.windows) end = Math.max(at, end) + ms;
    return end;
  }

  get speaking(): boolean {
    return this.active > 0 || Date.now() < this.playbackEnd;
  }

  /** Queue an utterance; resolves when it has been synthesized and handed to the renderer. */
  speak(text: string): Promise<void> {
    const trimmed = text.trim();
    if (!trimmed) return Promise.resolve();
    const generation = this.generation;
    this.active += 1;
    const run = this.tail.then(async () => {
      try {
        for (const piece of chunks(trimmed)) {
          if (generation !== this.generation) return;
          await this.stream(piece, generation);
        }
      } finally {
        this.active -= 1;
      }
    });
    this.tail = run.catch(() => undefined);
    return run;
  }

  /** Queue raw PCM playback (the ack chime); same ordering and barge-in as speech. */
  play(pcm: Uint8Array): Promise<void> {
    if (!pcm.byteLength) return Promise.resolve();
    const generation = this.generation;
    this.active += 1;
    const run = this.tail.then(async () => {
      try {
        if (generation !== this.generation) return;
        this.deps.emit({ type: "start" });
        this.emitChunk(pcm);
        this.deps.emit({ type: "end" });
      } finally {
        this.active -= 1;
      }
    });
    this.tail = run.catch(() => undefined);
    return run;
  }

  /** Cut the current utterance and skip what is queued (barge-in or end of call). */
  stop(): void {
    this.generation += 1;
    this.abort?.abort();
    this.windows = [];
    this.deps.emit({ type: "stop" });
  }

  /** 24 kHz PCM16 mono is 48 bytes per ms of audio. */
  private emitChunk(pcm: Uint8Array): void {
    this.deps.emit({ type: "chunk", pcm });
    this.windows.push({ at: Date.now(), ms: pcm.byteLength / 48 });
    if (this.windows.length > 500) this.windows.splice(0, 250);
  }

  private async stream(text: string, generation: number): Promise<void> {
    const key = this.deps.key();
    if (!key) throw new Error("No Inworld API key.");
    this.abort = new AbortController();
    const alive = () => generation === this.generation;
    this.deps.emit({ type: "start" });
    try {
      const res = await inworldRequest(key, "/tts/v1/voice:stream", {
        method: "POST",
        contentType: "application/json",
        body: JSON.stringify({
          text,
          voiceId: this.deps.voiceId(),
          modelId: VOICE_TTS_MODEL,
          deliveryMode: "CREATIVE",
          audioConfig: { audioEncoding: "PCM", sampleRateHertz: 24_000 },
        }),
        signal: this.abort.signal,
      });
      if (!res.body) throw new Error("Inworld returned no audio stream.");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let pending = "";
      const consume = (line: string) => {
        if (!line.trim() || !alive()) return;
        const message = JSON.parse(line) as { result?: { audioContent?: string }; error?: { message?: string } };
        if (message.error) throw new Error(message.error.message ?? "Speech synthesis failed.");
        const audio = message.result?.audioContent;
        if (audio) this.emitChunk(new Uint8Array(Buffer.from(audio, "base64")));
      };
      for (;;) {
        const { done, value } = await reader.read();
        if (done || !alive()) break;
        pending += decoder.decode(value, { stream: true });
        let newline: number;
        while ((newline = pending.indexOf("\n")) !== -1) {
          const line = pending.slice(0, newline);
          pending = pending.slice(newline + 1);
          consume(line);
        }
      }
      pending += decoder.decode();
      consume(pending);
    } catch (error) {
      // A deliberate stop() aborts the fetch; that is not a failure.
      if (!alive() || this.abort?.signal.aborted) return;
      throw error;
    } finally {
      if (alive()) this.deps.emit({ type: "end" });
    }
  }
}
