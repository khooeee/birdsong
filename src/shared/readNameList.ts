/** The text items of a saved list, or undefined when it isn't a list or holds none. */
export function readNameList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const names = value.filter((item): item is string => typeof item === "string");
  return names.length ? names : undefined;
}
