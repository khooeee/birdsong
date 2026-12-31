import type { CronInput } from "../../../shared/cronInput";
import type { CronDraft } from "./CronDraft";

/** What crons.json stores: Home crons drop the fields Home ignores; new-session crons omit the default target. */
export function cronFromDraft({
  target, agent, modelValue, effortValue, speedValue, cwd, pin, title, workflow, prompt, ...common
}: CronDraft): CronInput {
  if (target === "home") return { target, ...common, prompt };
  return { title, agent, modelValue, effortValue, speedValue, cwd, ...common, pin, workflow, prompt: prompt.trim() ? prompt : undefined };
}
