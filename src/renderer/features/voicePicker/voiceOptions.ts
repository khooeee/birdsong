import type { InworldVoice } from "../../../shared/inworldVoice";
import { voiceTraits } from "./voiceTraits";

function haystack(voice: InworldVoice): string {
  const own = voice.source === "SYSTEM" ? "" : "custom mine";
  return `${voice.displayName} ${voice.voiceId} ${voice.languageCode} ${voice.gender} ${own} ${voice.description}`.toLowerCase();
}

function rank(voice: InworldVoice, query: string): number {
  const name = voice.displayName.toLowerCase();
  if (query && (name.startsWith(query) || voice.voiceId.toLowerCase().startsWith(query))) return 0;
  return 1;
}

/**
 * Voices whose name, id, language, gender or description contain every word of `query`.
 * The workspace's own voices come first, then names that start with the query, then by name.
 */
export function voiceOptions(voices: InworldVoice[], query: string) {
  const q = query.trim().toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);
  const hits = words.length ? voices.filter((voice) => words.every((word) => haystack(voice).includes(word))) : [...voices];
  if (!hits.length && q) return [{ id: query.trim(), name: query.trim(), traits: "Use custom ID" }];
  hits.sort(
    (a, b) =>
      Number(a.source === "SYSTEM") - Number(b.source === "SYSTEM") ||
      rank(a, q) - rank(b, q) ||
      a.displayName.localeCompare(b.displayName),
  );
  return hits.map((voice) => ({
    id: voice.voiceId,
    name: voice.displayName,
    traits: voiceTraits(voice),
    description: voice.description,
  }));
}
