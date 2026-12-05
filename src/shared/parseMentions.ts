/** `@name` or `@"quoted name"` at the start or after whitespace, so emails like a@b.com don't count. */
const MENTION = /(?:^|\s)@(?:"((?:[^"\\]|\\.)*)"|([^\s"]\S*))/g;

/** The names mentioned in `text`, unquoted, in order (see `mentionToken`). */
export function parseMentions(text: string): string[] {
  const names: string[] = [];
  for (const match of text.matchAll(MENTION)) {
    const name = match[1] === undefined ? match[2] : match[1].replace(/\\(.)/g, "$1");
    if (name) names.push(name);
  }
  return names;
}
