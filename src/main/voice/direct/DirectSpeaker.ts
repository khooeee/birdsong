import type { VoiceDirectPlay } from "../../../shared/voiceDirectPlay";
import { inworldRequest } from "../inworldRequest";
import { VOICE_TTS_MODEL } from "../voiceTtsModel";
import type { SpeakerEcho, WordAlignment } from "./SpeakerEcho";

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
  echo: () => SpeakerEcho | undefined;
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

  constructor(private readonly deps: Deps) {}

  get speaking(): boolean {
    return this.active > 0;
  }

  /** Queue an utterance; resolves when it has been synthesized and handed to the renderer. */
  speak(text: string): Promise<void> {
    const trimmed = text.trim();
    if (!trimmed) return Promise.resolve();
    return this.enqueue(async (generation) => {
      for (const piece of chunks(trimmed)) {
        if (generation !== this.generation) return;
        await this.stream(piece, generation);
      }
    });
  }

  /** Queue raw PCM playback (the ack chime); same ordering and barge-in as speech. */
  play(pcm: Uint8Array): Promise<void> {
    if (!pcm.byteLength) return Promise.resolve();
    return this.enqueue(async (generation) => {
      if (generation !== this.generation) return;
      this.deps.emit({ type: "start" });
      this.deps.emit({ type: "chunk", pcm });
      this.deps.emit({ type: "end" });
    });
  }

  /** Cut the current utterance and skip what is queued (barge-in or end of call). */
  stop(): void {
    this.generation += 1;
    this.abort?.abort();
    this.deps.emit({ type: "stop" });
  }

  /** Runs `play` after everything queued before it. It gets the generation it was queued in, which `stop` ends. */
  private enqueue(play: (generation: number) => Promise<void>): Promise<void> {
    const generation = this.generation;
    this.active += 1;
    const run = this.tail.then(() => play(generation)).finally(() => { this.active -= 1; });
    this.tail = run.catch(() => undefined);
    return run;
  }

  private async stream(text: string, generation: number): Promise<void> {
    const key = this.deps.key();
    if (!key) throw new Error("No Inworld API key.");
    this.abort = new AbortController();
    const alive = () => generation === this.generation;
    const echo = this.deps.echo();
    const id = echo?.begin();
    this.deps.emit({ type: "start", id });
    try {
      const res = await inworldRequest(key, "/tts/v1/voice:stream", {
        method: "POST",
        contentType: "application/json",
        body: JSON.stringify({
          text,
          voiceId: this.deps.voiceId(),
          modelId: VOICE_TTS_MODEL,
          deliveryMode: "CREATIVE",
          // The iPhone can finish playing the first phrase before synthesis ends.
          ...(id !== undefined && { timestampType: "WORD", timestampTransportStrategy: "SYNC" }),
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
        const message = JSON.parse(line) as {
          result?: { audioContent?: string; timestampInfo?: { wordAlignment?: WordAlignment } };
          error?: { message?: string };
        };
        if (message.error) throw new Error(message.error.message ?? "Speech synthesis failed.");
        const alignment = message.result?.timestampInfo?.wordAlignment;
        if (alignment && id !== undefined) echo?.align(id, alignment);
        const audio = message.result?.audioContent;
        if (audio) this.deps.emit({ type: "chunk", pcm: new Uint8Array(Buffer.from(audio, "base64")) });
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
