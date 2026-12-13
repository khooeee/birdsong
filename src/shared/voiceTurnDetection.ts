/** How long voice waits through pauses before a transcript becomes a prompt. */
export type VoiceTurnDetection = "default" | "relaxed" | "patient";

export const VOICE_TURN_DETECTIONS: readonly { value: VoiceTurnDetection; label: string }[] = [
  { value: "default", label: "Quickly" },
  { value: "relaxed", label: "A little longer" },
  { value: "patient", label: "Patiently" },
];
