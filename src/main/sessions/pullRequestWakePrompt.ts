import type { SnoozePrompts } from "../../shared/snoozePrompts";

/**
 * The prompt a pull request snooze sends when it ends, led by the result so the agent knows which PR and how it went.
 * Undefined when there is no prompt, no checks appeared, or the PR closed or merged.
 */
export function pullRequestWakePrompt(prompts: SnoozePrompts | undefined, label: string, result: string): string | undefined {
  const [lead, text] =
    result === "passed" ? [`Checks passed on ${label}.`, prompts?.prompt ?? prompts?.ifPassed] :
    result === "failed" ? [`Checks failed on ${label}.`, prompts?.prompt ?? prompts?.ifFailed] :
    result === "approved" ? [`${label} was approved.`, prompts?.prompt] :
    [];
  return text && `${lead}\n\n${text}`;
}
