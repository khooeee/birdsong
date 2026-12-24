import type { VoiceStatus } from "../../shared/voiceStatus";

/**
 * Text JSON frames on the phone's direct-voice socket (`/voice/phone`). Binary frames are
 * headerless PCM16 audio: mic up at 16 kHz, agent speech down at 24 kHz. The CoreS3 sends and gets the
 * same messages over Bluetooth.
 */
export type PhoneVoiceClientMessage =
  | { type: "stop" }
  /** Skip the rest of what is being spoken. */
  | { type: "interrupt" }
  | { type: "mic"; paused: boolean }
  | { type: "speaker"; active: boolean }
  | { type: "played"; id: number; frames: number };

export type PhoneVoiceServerMessage =
  | { type: "open" }
  | { type: "activity"; activity: VoiceStatus["activity"] }
  | { type: "mic"; paused: boolean }
  | { type: "play"; event: "start" | "end" | "stop"; id?: number }
  | { type: "ended"; reason?: string }
  | { type: "error"; message: string; conflict?: boolean };
