import type { InworldVoice } from "../../../shared/inworldVoice";

/** Compact summary for both the selected voice and the browser rows. */
export function voiceTraits(voice: InworldVoice): string {
  return [voice.gender, voice.languageCode, voice.ageGroup.replaceAll("_", "-"), voice.source === "SYSTEM" ? "" : "yours"]
    .filter(Boolean)
    .join(" · ");
}
