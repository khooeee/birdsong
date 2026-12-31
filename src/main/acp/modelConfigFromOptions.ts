import type * as acp from "@agentclientprotocol/sdk/unstable";
import { configChoices } from "../../shared/sessionConfigSelect";
import type { SessionModelConfig } from "../../shared/session";

/** Name of a select option's current value. Claude's "default" model names the resolved model in its description. */
function currentName(option: acp.SessionConfigOption): string | undefined {
  if (option.type !== "select") return undefined;
  const current = configChoices(option).find((value) => value.value === option.currentValue);
  if (!current) return option.currentValue;
  return current.value === "default" && current.description ? current.description : current.name;
}

/** Model, effort and speed from ACP session config options (categories `model` / `thought_level` / `speed`). */
export function modelConfigFromOptions(
  options: acp.SessionConfigOption[] | null | undefined,
): SessionModelConfig | null {
  const model = options?.find((option) => option.category === "model");
  const effort = options?.find((option) => option.category === "thought_level");
  const speed = options?.find((option) => option.category === "speed" && option.type === "select");
  if (!model && !effort) return null;
  return {
    model: model && currentName(model),
    effort: effort && currentName(effort),
    speed: speed && currentName(speed),
    modelValue: model?.type === "select" ? model.currentValue : undefined,
    effortValue: effort?.type === "select" ? effort.currentValue : undefined,
    speedValue: speed?.type === "select" ? speed.currentValue : undefined,
    // ACP lists speeds from slowest to fastest.
    faster: (speed?.type === "select" && configChoices(speed)[0]?.value !== speed.currentValue) || undefined,
  };
}
