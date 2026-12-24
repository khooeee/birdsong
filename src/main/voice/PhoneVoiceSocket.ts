import { isRecord } from "../../shared/isRecord";
import type { VoiceDirectPlay } from "../../shared/voiceDirectPlay";
import type { VoiceStatus } from "../../shared/voiceStatus";
import { SpeakerEcho } from "./direct/SpeakerEcho";
import type { PhoneVoiceClientMessage } from "./phoneVoiceMessages";
import type { VoiceChannel } from "./VoiceChannel";

type Handlers = {
  /** A PCM16 16 kHz mono mic chunk. */
  audio: (pcm: Uint8Array) => void;
  control: (message: PhoneVoiceClientMessage) => void;
  closed: () => void;
};

/** One phone's (or CoreS3's) side of a direct voice call: PCM both ways, JSON for control. */
export class PhoneVoiceSocket {
  readonly echo = new SpeakerEcho();
  private ended = false;

  constructor(private readonly channel: VoiceChannel, private readonly handlers: Handlers) {
    channel.listen({
      audio: (pcm) => this.handlers.audio(pcm),
      message: (message) => this.receive(message),
      closed: () => {
        if (this.ended) return;
        this.ended = true;
        this.handlers.closed();
      },
    });
  }

  private receive(value: unknown): void {
    if (!isRecord(value)) return;
    const message = value as PhoneVoiceClientMessage;
    if (message.type === "speaker" && typeof message.active === "boolean") {
      this.echo.setActive(message.active);
    } else if (message.type === "played" && Number.isSafeInteger(message.id) && Number.isSafeInteger(message.frames)) {
      this.echo.played(message.id, message.frames);
    } else if (
      message.type === "stop" || message.type === "interrupt" ||
      (message.type === "mic" && typeof message.paused === "boolean")
    ) {
      this.handlers.control(message);
    }
  }

  /** A TTS event for the phone: "chunk" goes as audio, the rest as JSON. */
  play(event: VoiceDirectPlay): void {
    if (event.type === "chunk") return this.channel.sendAudio(event.pcm);
    if (event.type === "stop") this.echo.interrupt();
    this.channel.send({ type: "play", event: event.type, id: event.type === "start" ? event.id : undefined });
  }

  sendOpen(): void {
    this.channel.send({ type: "open" });
  }

  sendActivity(activity: VoiceStatus["activity"]): void {
    this.channel.send({ type: "activity", activity });
  }

  sendPauseMic(): void {
    this.channel.send({ type: "mic", paused: true });
  }

  /** Voice ended on the Mac; the phone hangs up. */
  end(reason?: string): void {
    this.channel.send({ type: "ended", ...(reason ? { reason } : {}) });
    this.channel.close();
  }

  /** The call couldn't start; `conflict` tells the phone not to retry. */
  fail(message: string, conflict = false): void {
    this.channel.send({ type: "error", message, ...(conflict ? { conflict: true } : {}) });
    this.channel.close();
  }
}
