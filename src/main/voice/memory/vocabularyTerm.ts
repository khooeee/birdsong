/** Inworld rejects the entire transcription request for a single unsupported character. */
export function vocabularyTerm(text: string): string {
  const term = text.normalize("NFC")
    .replace(/[‘’]/g, "'")
    .replace(/[‐‑–—]/g, "-")
    .replace(/[^\p{L}\p{N}.,'():!?;-]+/gu, " ")
    .trim();
  return /[\p{L}\p{N}]/u.test(term) && term.length <= 64 ? term : "";
}
