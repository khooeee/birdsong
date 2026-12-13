/** Main → renderer instruction for the desktop microphone and speaker. */
export type VoiceCommand =
  | { type: "direct"; micPaused: boolean }
  | { type: "mic"; paused: boolean }
  | { type: "disconnect" };
