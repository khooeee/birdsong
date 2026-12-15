import type { WebSocket } from "ws";
import type { VoiceDirectPlay } from "../../shared/voiceDirectPlay";
import type { VoiceStatus } from "../../shared/voiceStatus";
import { SpeakerEcho } from "./direct/SpeakerEcho";
import type { PhoneVoiceClientMessage, PhoneVoiceServerMessage } from "./phoneVoiceMessages";

type Handlers = {
  /** A PCM16 16 kHz mono mic chunk. */
  audio: (pcm: Uint8Array) => void;
  control: (message: PhoneVoiceClientMessage) => void;
  closed: () => void;
};

/** One phone's side of a direct voice call: binary PCM both ways, JSON for control. */
export class PhoneVoiceSocket {
  readonly echo = new SpeakerEcho();
  private ended = false;

  constructor(private readonly ws: WebSocket, private readonly handlers: Handlers) {
    ws.on("message", (data: WebSocket.RawData, isBinary: boolean) => {
      const bytes = Buffer.isBuffer(data) ? data : Array.isArray(data) ? Buffer.concat(data) : Buffer.from(data);
      if (isBinary) {
        this.handlers.audio(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength));
        return;
      }
      try {
        const message = JSON.parse(bytes.toString()) as PhoneVoiceClientMessage;
        if (message.type === "speaker" && typeof message.active === "boolean") {
          this.echo.setActive(message.active);
        } else if (message.type === "played" && Number.isSafeInteger(message.id) && Number.isSafeInteger(message.frames)) {
          this.echo.played(message.id, message.frames);
        } else if (message.type === "stop" || (message.type === "mic" && typeof message.paused === "boolean")) {
          this.handlers.control(message);
        }
      } catch {
        // Not JSON: ignore.
      }
    });
    ws.on("close", () => {
      if (this.ended) return;
      this.ended = true;
      this.handlers.closed();
    });
    // 'close' always follows; swallow so it can't crash the process.
    ws.on("error", () => {});
  }

  /** A TTS event for the phone: "chunk" goes as a binary frame, the rest as JSON. */
  play(event: VoiceDirectPlay): void {
    if (event.type === "chunk") {
      this.sendBinary(event.pcm);
      return;
    }
    if (event.type === "stop") this.echo.interrupt();
    this.send({ type: "play", event: event.type, id: event.type === "start" ? event.id : undefined });
  }

  sendOpen(): void {
    this.send({ type: "open" });
  }

  sendActivity(activity: VoiceStatus["activity"]): void {
    this.send({ type: "activity", activity });
  }

  sendPauseMic(): void {
    this.send({ type: "mic", paused: true });
  }

  /** Voice ended on the Mac; the phone hangs up. */
  end(reason?: string): void {
    this.send({ type: "ended", ...(reason ? { reason } : {}) });
    this.ws.close();
  }

  /** The call couldn't start; `conflict` tells the phone not to retry. */
  fail(message: string, conflict = false): void {
    this.send({ type: "error", message, ...(conflict ? { conflict: true } : {}) });
    this.ws.close();
  }

  private send(message: PhoneVoiceServerMessage): void {
    if (this.ws.readyState === this.ws.OPEN) this.ws.send(JSON.stringify(message));
  }

  private sendBinary(pcm: Uint8Array): void {
    if (this.ws.readyState !== this.ws.OPEN) return;
    this.ws.send(Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength), { binary: true });
  }
}
