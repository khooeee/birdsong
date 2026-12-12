import type { InworldVoice } from "../../../shared/inworldVoice";

const languages = new Intl.DisplayNames("en", { type: "language" });

// Group en-US and en-GB under English. Keep the exact locale searchable.
function languageName(code: string): string {
  const base = code.split(/[-_]/)[0];
  return /^[a-z]{2,3}$/i.test(base) ? languages.of(base) ?? code : code;
}

function fields(voice: InworldVoice) {
  return {
    Gender: [voice.gender],
    Language: [languageName(voice.languageCode)],
    Age: [voice.ageGroup.replaceAll("_", "-")],
    Tags: voice.tags,
  };
}

type Group = keyof ReturnType<typeof fields>;
export type VoiceFilters = Partial<Record<Group, string[]>>;

function rank(voice: InworldVoice, query: string): number {
  if (voice.displayName.toLowerCase().startsWith(query) || voice.voiceId.toLowerCase().startsWith(query)) return 0;
  return 1;
}

// A substring search for "male" would also return every "female" voice.
function matches(text: string, word: string): boolean {
  return word === "male" ? /\bmale\b/.test(text) : text.includes(word);
}

/** Build the search index and filter menus once per catalog, including workspace voices with sparse metadata. */
export function voiceOptions(voices: InworldVoice[]) {
  const items = voices.map((voice) => {
    const values = fields(voice);
    const own = voice.source === "SYSTEM" ? "" : "custom mine yours";
    const text = [voice.displayName, voice.voiceId, voice.languageCode, voice.description, own, ...Object.values(values).flat()];
    return { voice, values, text: text.join(" ").toLowerCase() };
  });
  const groups = (["Gender", "Language", "Age", "Tags"] as const).map((name) => {
    const options = new Set(items.flatMap(({ values }) => values[name]).filter(Boolean));
    return { name, options: [...options].sort((a, b) => a.localeCompare(b)) };
  });

  function search(query: string, filters: VoiceFilters) {
    const q = query.toLowerCase().trim();
    const words = q.split(/\s+/).filter(Boolean);
    // Match any checked value within a filter and require every active filter.
    return items.filter(({ values, text }) =>
      groups.every(({ name }) => !filters[name]?.length || filters[name].some((value) => values[name].includes(value))) &&
      words.every((word) => matches(text, word)),
    ).map(({ voice }) => voice).sort((a, b) =>
      Number(a.source === "SYSTEM") - Number(b.source === "SYSTEM") ||
      rank(a, q) - rank(b, q) ||
      a.displayName.localeCompare(b.displayName),
    );
  }

  return { groups, search };
}
