import type { PhoneVoiceServerMessage } from "./phoneVoiceMessages";

export type VoiceChannelHandlers = {
  /** A JSON message, not checked yet. */
  message: (message: unknown) => void;
  /** A PCM16 16 kHz mono mic chunk. On the device's own end, agent speech at 24 kHz. */
  audio: (pcm: Uint8Array) => void;
  closed: () => void;
};

/**
 * One device's connection during a voice call: a WebSocket or the CoreS3's Bluetooth link. `Sent` is what this end
 * says; the device's own end says `PhoneVoiceClientMessage`.
 */
export interface VoiceChannel<Sent = PhoneVoiceServerMessage> {
  listen(handlers: VoiceChannelHandlers): void;
  send(message: Sent): void;
  /** Agent speech as PCM16 24 kHz mono. From the device's own end, mic audio at 16 kHz. */
  sendAudio(pcm: Uint8Array): void;
  close(): void;
}
