import type { ChoiceKind } from "./choiceKind";

export const choiceLabels: Record<ChoiceKind, { dialog: string; filter: string; list: string; empty: string }> = {
  model: { dialog: "Choose a model", filter: "Filter models", list: "Models", empty: "No matching models" },
  effort: { dialog: "Choose an effort level", filter: "Filter effort levels", list: "Effort levels", empty: "No matching effort levels" },
  speed: { dialog: "Choose a speed", filter: "Filter speeds", list: "Speeds", empty: "No matching speeds" },
};
