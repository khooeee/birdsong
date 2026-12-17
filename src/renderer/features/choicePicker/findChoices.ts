import type { ChoiceRow } from "./choiceRows";

/** Choices whose name and group heading together contain every typed word, in any order. */
export function findChoices(rows: ChoiceRow[], query: string): ChoiceRow[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter(({ name, group = "" }) => {
    const text = `${group} ${name}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
