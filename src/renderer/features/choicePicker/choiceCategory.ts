import type { ConfigMenuCategory } from "../../../shared/configMenuCategory";
import type { ChoiceKind } from "./choiceKind";

/** The ACP config option category each list edits. */
export const choiceCategory: Record<ChoiceKind, ConfigMenuCategory> = {
  model: "model",
  effort: "thought_level",
  speed: "speed",
};
