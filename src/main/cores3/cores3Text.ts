/** The CoreS3's fonts lack typographic punctuation and emoji. */
const PLAIN: Record<string, string> = {
  "“": '"', "”": '"', "‘": "'", "’": "'", "–": "-", "—": "-", "−": "-", "…": "...", "•": "-", "·": "-", "→": "->",
};
const MAX_CHARACTERS = 120;

/** `text` as the CoreS3's screen can draw it: plain punctuation, no accents on Latin letters and no emoji. */
export function cores3Text(text: string): string {
  const plain = text
    .replace(/[“”‘’–—−…•·→]/g, (character) => PLAIN[character]!)
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\uFE0F\u200D\u20E3]/gu, "")
    .normalize("NFD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim();
  return [...plain].slice(0, MAX_CHARACTERS).join("");
}
