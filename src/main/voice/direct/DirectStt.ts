import { isRecord } from "../../../shared/isRecord";
import type { SttTurnSilence } from "./sttTurnSilence";

export type SttEvent =
  | { type: "speechStarted" }
  | { type: "speechStopped" }
  | { type: "final"; text: string }
  | { type: "error"; message: string };

const STT_URL = "wss://api.inworld.ai/stt/v1/transcribe:streamBidirectional";
/** About 100 ms of 16 kHz PCM16 per binary frame. */
const MAX_QUEUED_MS = 10_000;

type Config = {
  language?: string;
  prompts: string[];
  turnSilence?: SttTurnSilence;
};

/**
 * Inworld's streaming speech-to-text for direct voice: mic PCM in as binary frames, final
 * transcripts and speech-activity events out. The API key stays in main.
 */
export class DirectStt {
  private socket: WebSocket | null = null;
  private readonly pending: ArrayBuffer[] = [];
  private pendingBytes = 0;
  private ended = false;

  constructor(
    private readonly key: string,
    private readonly config: Config,
    private readonly onEvent: (event: SttEvent) => void,
  ) {}

  start(): void {
    // Node's WebSocket (undici) takes headers; the DOM typings only know subprotocols.
    const init = { headers: { Authorization: `Basic ${this.key}` } } as unknown as string[];
    const socket = new WebSocket(STT_URL, init);
    this.socket = socket;
    socket.onopen = () => {
      if (this.ended) return socket.close();
      socket.send(JSON.stringify({
        transcribeConfig: {
          modelId: "inworld/inworld-stt-1",
          audioEncoding: "LINEAR16",
          sampleRateHertz: 16_000,
          numberOfChannels: 1,
          ...(this.config.language ? { language: this.config.language } : {}),
          ...(this.config.prompts.length ? { prompts: this.config.prompts } : {}),
          ...(this.config.turnSilence ? { inworldSttV1Config: this.config.turnSilence } : {}),
        },
        audioProtocol: "BINARY",
      }));
      for (const chunk of this.pending.splice(0)) socket.send(chunk);
      this.pendingBytes = 0;
    };
    socket.onmessage = (message) => this.receive(message.data);
    socket.onerror = () => this.fail("Speech-to-text connection failed.");
    socket.onclose = () => {
      if (!this.ended) this.fail("The speech-to-text connection closed.");
    };
  }

  /** One mic chunk; queued while the socket is still connecting. */
  sendAudio(pcm: Uint8Array): void {
    if (this.ended) return;
    // Copy into a plain ArrayBuffer; ipc chunks can arrive pooled or shared.
    const chunk = new Uint8Array(pcm).buffer;
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(chunk);
      return;
    }
    // 16 kHz mono PCM16 is 32 bytes per ms; drop the oldest audio past the cap.
    const cap = MAX_QUEUED_MS * 32;
    this.pending.push(chunk);
    this.pendingBytes += chunk.byteLength;
    while (this.pendingBytes > cap && this.pending.length > 1) {
      this.pendingBytes -= this.pending.shift()!.byteLength;
    }
  }

  end(): void {
    this.ended = true;
    this.pending.length = 0;
    this.socket?.close();
    this.socket = null;
  }

  private fail(message: string): void {
    if (this.ended) return;
    this.ended = true;
    this.onEvent({ type: "error", message });
  }

  private receive(data: unknown): void {
    if (typeof data !== "string") return;
    try {
      const event = JSON.parse(data) as unknown;
      if (!isRecord(event)) return;
      const result = event.result;
      if (!isRecord(result)) {
        const error = isRecord(event.error) ? event.error.message : event.message;
        if (typeof error === "string" && error) this.fail(error);
        return;
      }
      if (isRecord(result.speechStarted)) return this.onEvent({ type: "speechStarted" });
      if (isRecord(result.speechStopped)) return this.onEvent({ type: "speechStopped" });
      const transcription = result.transcription;
      if (!isRecord(transcription) || transcription.isFinal !== true) return;
      const text = typeof transcription.transcript === "string" ? transcription.transcript.trim() : "";
      if (text) this.onEvent({ type: "final", text });
    } catch {
      // Not JSON; nothing main can use.
    }
  }
}
