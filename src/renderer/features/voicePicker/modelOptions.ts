import type { InworldModel } from "../../../shared/inworldModel";

/** Each ID includes the provider and model name. An exact ID wins even if it lacks tool support. */
export function modelOptions(models: InworldModel[], query: string) {
  const text = query.trim();
  const lower = text.toLowerCase();
  const words = lower.split(/\s+/);
  const hits = models.filter(({ id }) => words.every((word) => id.toLowerCase().includes(word)));
  hits.sort((a, b) =>
    Number(b.id.toLowerCase() === lower) - Number(a.id.toLowerCase() === lower) ||
    Number(b.functionCalling) - Number(a.functionCalling) ||
    a.id.localeCompare(b.id),
  );
  const options = hits.map(({ id, functionCalling }) => ({
    id,
    name: id,
    traits: functionCalling ? "Tool calling" : "No tool calling",
  }));
  // A custom router ID can also be a prefix of a listed model.
  if (text && hits[0]?.id.toLowerCase() !== lower) {
    options.push({ id: text, name: text, traits: "Use custom ID" });
  }
  return options;
}
