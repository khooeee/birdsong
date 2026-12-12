/** Named groups use the trimmed name as their identity. */
export function snoozeGroupName(value: unknown): string | undefined {
  return typeof value === "string" ? value.trim() || undefined : undefined;
}
