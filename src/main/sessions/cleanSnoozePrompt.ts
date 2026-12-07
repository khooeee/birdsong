/** Trims a snooze's wake prompt and drops an empty one. */
export function cleanSnoozePrompt(raw: unknown): string | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== "string") throw new Error("prompt must be a string");
  return raw.trim() || undefined;
}
