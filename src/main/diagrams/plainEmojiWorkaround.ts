/**
 * resvg draws a whole label as boxes when no font has one of its characters, and the emoji font lacks the invisible
 * ones that color or join emoji. Drop those, so 👩‍💻 becomes 👩💻 and 👍🏽 becomes 👍. A joiner between letters
 * stays, since scripts such as Persian and Hindi need it.
 */
export function plainEmoji(text: string): string {
  return text
    .replace(/[\u{1F3FB}-\u{1F3FF}\uFE0F\u20E3]/gu, "")
    .replace(/(?<=\p{Extended_Pictographic})\u200D/gu, "");
}
