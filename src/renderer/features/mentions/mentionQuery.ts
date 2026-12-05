/** The `@` token the caret is in: from the `@` to the end of the token, and what is typed between `@` and the caret. */
export interface MentionQuery {
  start: number;
  end: number;
  query: string;
}

/** The mention being typed at `caret`: an `@` at the start or after whitespace, with no space before the caret. */
export function mentionQuery(text: string, caret: number): MentionQuery | null {
  const before = text.slice(0, caret);
  const match = /(?:^|\s)@([^\s@"]*)$/.exec(before);
  if (!match) return null;
  const start = before.length - match[1].length - 1;
  const rest = /^[^\s]*/.exec(text.slice(caret))?.[0] ?? "";
  return { start, end: caret + rest.length, query: match[1] };
}
