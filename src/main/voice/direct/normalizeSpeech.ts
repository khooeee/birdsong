/** Lowercase words without punctuation, so a spoken answer can match an option's name. */
export function normalizeSpeech(text: string): string {
  return text.toLowerCase().replace(/[\s.,!?'"-]+/g, " ").trim();
}
