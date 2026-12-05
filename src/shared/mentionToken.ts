/**
 * `@name` as typed into a prompt: quoted when it holds a space, quote or backslash, so a path or a
 * session title with spaces stays one mention. `parseMentions` reads it back.
 */
export function mentionToken(name: string): string {
  return /[\s"\\]/.test(name) ? `@"${name.replace(/[\\"]/g, "\\$&")}"` : `@${name}`;
}
