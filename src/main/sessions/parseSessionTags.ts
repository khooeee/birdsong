const MAX_TAG_LENGTH = 40;
const MAX_TAGS = 12;

/** Validate a replacement tag list: trimmed, blanks dropped, and repeats (ignoring case) removed in the order given. */
export function parseSessionTags(value: unknown): string[] {
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw new Error("tags must be a list of strings");
  }
  const tags = new Map<string, string>();
  for (const tag of value.map((item) => item.trim())) {
    if (!tag || tags.has(tag.toLowerCase())) continue;
    if (/[\r\n]/.test(tag)) throw new Error("A tag must fit on one line");
    if (tag.length > MAX_TAG_LENGTH) throw new Error(`A tag can have at most ${MAX_TAG_LENGTH} characters`);
    tags.set(tag.toLowerCase(), tag);
  }
  if (tags.size > MAX_TAGS) throw new Error(`A session can have at most ${MAX_TAGS} tags`);
  return [...tags.values()];
}
