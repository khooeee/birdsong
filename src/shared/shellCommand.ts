/**
 * The command a composer draft runs in shell mode: a `!` as its first character switches the composer to the
 * shell. Null for an ordinary prompt; empty while only the `!` is typed.
 */
export function shellCommand(draft: string): string | null {
  return draft.startsWith("!") ? draft.slice(1).trim() : null;
}
