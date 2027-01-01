/** Only GitHub owner/repo pairs, never remote commands, credentials, arbitrary hosts or Git options. */
export function sandboxRepository(input: string): string | null {
  const match = /^(?:https:\/\/github\.com\/)?([a-z0-9][a-z0-9-]{0,38})\/([a-z0-9_.-]{1,100})\/?$/i.exec(input.trim());
  if (!match) return null;
  const name = match[2].replace(/\.git$/i, "");
  if (!name || name === "." || name === "..") return null;
  return match[1] + "/" + name;
}
