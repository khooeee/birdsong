import type { CronInput } from "../../../shared/cronInput";
import type { CronDraft } from "./CronDraft";

/** What crons.json stores: Home crons drop the fields Home ignores; new-session crons omit the default target. */
export function cronFromDraft({ target, agent, cwd, pin, title, ...common }: CronDraft): CronInput {
  return target === "home" ? { target, ...common } : { title, agent, cwd, ...common, pin };
}
