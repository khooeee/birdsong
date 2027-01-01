import type { CronInput } from "../../../shared/cronInput";
import type { CronDraft } from "./CronDraft";

/** What crons.json stores; omits the default `target`. */
export function cronFromDraft({
  target: _target, agent, modelValue, effortValue, speedValue, cwd, pin, title, workflow, prompt, ...common
}: CronDraft): CronInput {
  return { title, agent, modelValue, effortValue, speedValue, cwd, ...common, pin, workflow, prompt: prompt.trim() ? prompt : undefined };
}
