/** Drops ANSI color and cursor codes, so a CLI's styled output reads as plain text. */
export function stripAnsi(text: string): string {
  return text.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "");
}
