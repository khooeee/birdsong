import { errorMessage } from "../../shared/errorMessage";

/** Keep valid entries and report errors with their original positions in the file. */
export function parseJsonEntries<T>(
  document: unknown,
  key: string,
  parseEntry: (entry: unknown) => T,
): { entries: T[]; errors: string[] } {
  const raw = (document as Record<string, unknown> | null)?.[key];
  if (!Array.isArray(raw)) return { entries: [], errors: [`expected { "${key}": [...] }`] };

  const entries: T[] = [];
  const errors: string[] = [];
  raw.forEach((entry, index) => {
    try {
      entries.push(parseEntry(entry));
    } catch (error) {
      errors.push(`${key}[${index}]: ${errorMessage(error)}`);
    }
  });
  return { entries, errors };
}
