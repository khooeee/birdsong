import type { VoiceStatus } from "../../../shared/voiceStatus";

/** Mic tooltip on a session while voice is on another one: where it is, and that a click moves it here. */
export function voiceElsewhereTooltip({ sessionTitle }: VoiceStatus): string {
  const where = sessionTitle ? `“${sessionTitle}”` : "another session";
  return `Voice is on ${where}.\nClick to move it here.`;
}
