import type { PhoneVoiceServerMessage } from "../voice/phoneVoiceMessages";
import type { VoiceChannel, VoiceChannelHandlers } from "../voice/VoiceChannel";
import type { Cores3Speaker } from "./Cores3Speaker";

/** One voice call from the CoreS3, over the Bluetooth link it shares with later calls. */
export class Cores3Channel implements VoiceChannel {
  private handlers: VoiceChannelHandlers | null = null;
  private open = true;

  constructor(
    private readonly speaker: Cores3Speaker,
    private readonly sendJson: (message: object) => void,
    private readonly onClose: () => void,
  ) {}

  /** False once either side hung up, which can happen before the call starts. */
  get active(): boolean {
    return this.open;
  }

  listen(handlers: VoiceChannelHandlers): void {
    this.handlers = handlers;
  }

  send(message: PhoneVoiceServerMessage): void {
    if (!this.open) return;
    if (message.type === "play") this.speaker.event(message);
    else this.sendJson(message);
  }

  sendAudio(pcm: Uint8Array): void {
    if (this.open) this.speaker.play(pcm);
  }

  close(): void {
    if (!this.open) return;
    this.open = false;
    this.speaker.clear();
    this.onClose();
    this.handlers?.closed();
  }

  receive(message: unknown): void {
    if (this.open) this.handlers?.message(message);
  }

  receiveAudio(pcm: Uint8Array): void {
    if (this.open) this.handlers?.audio(pcm);
  }

  /** The device hung up or went out of range. Unlike a phone, it starts a new call rather than resume this one. */
  hangUp(): void {
    this.receive({ type: "stop" });
    this.close();
  }
}
