/** Enough to narrow the search; the text check that follows covers the rest of a long query. */
const MAX_TRIGRAMS = 32;

/**
 * The index lookup for messages holding every three-letter piece of `needle`, or null when it is too short to have
 * one. Messages can match without containing the whole needle, so check their text too.
 */
export function trigramQuery(needle: string): string | null {
  const letters = [...needle];
  const trigrams = new Set<string>();
  for (let i = 0; i + 3 <= letters.length && trigrams.size < MAX_TRIGRAMS; i++) {
    trigrams.add(letters.slice(i, i + 3).join(""));
  }
  if (!trigrams.size) return null;
  return [...trigrams].map((trigram) => `"${trigram.replaceAll('"', '""')}"`).join(" AND ");
}
