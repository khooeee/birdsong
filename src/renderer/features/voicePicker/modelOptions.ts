import type { InworldModel } from "../../../shared/inworldModel";

/** Voice sessions need tools. Match the provider and model name in each eligible ID. */
export function modelOptions(models: InworldModel[], query: string) {
  const text = query.trim();
  const lower = text.toLowerCase();
  const words = lower.split(/\s+/);
  const hits = models.filter(({ id, functionCalling }) =>
    functionCalling && words.every((word) => id.toLowerCase().includes(word)),
  );
  hits.sort((a, b) =>
    Number(b.id.toLowerCase() === lower) - Number(a.id.toLowerCase() === lower) ||
    a.id.localeCompare(b.id),
  );
  const options = hits.map(({ id }) => ({ id, name: id }));
  // Check the full catalog so a hidden model cannot reappear as a custom ID.
  if (text && !models.some(({ id }) => id.toLowerCase() === lower)) {
    return [...options, { id: text, name: text, traits: "Use custom ID" }];
  }
  return options;
}
