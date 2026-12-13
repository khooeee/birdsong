/** Main → renderer playback for direct voice: TTS audio as headerless PCM16 mono, 24 kHz. */
export type VoiceDirectPlay =
  | { type: "start"; id?: number }
  | { type: "chunk"; pcm: Uint8Array }
  | { type: "end" }
  | { type: "stop" };
