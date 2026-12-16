import type { ModelRow } from "./modelRows";

/** Models whose name and group heading together contain every typed word, in any order. */
export function findModels(rows: ModelRow[], query: string): ModelRow[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter(({ name, group = "" }) => {
    const text = `${group} ${name}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
