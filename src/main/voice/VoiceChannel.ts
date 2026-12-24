import type { PhoneVoiceServerMessage } from "./phoneVoiceMessages";

export type VoiceChannelHandlers = {
  /** A JSON message, not checked yet. */
  message: (message: unknown) => void;
  /** A PCM16 16 kHz mono mic chunk. */
  audio: (pcm: Uint8Array) => void;
  closed: () => void;
};

/** One device's connection during a voice call: a phone's WebSocket or the CoreS3's Bluetooth link. */
export interface VoiceChannel {
  listen(handlers: VoiceChannelHandlers): void;
  send(message: PhoneVoiceServerMessage): void;
  /** Agent speech as PCM16 24 kHz mono. */
  sendAudio(pcm: Uint8Array): void;
  close(): void;
}
