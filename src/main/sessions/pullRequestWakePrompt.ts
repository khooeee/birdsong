/**
 * The prompt a pull request snooze sends when it ends, led by the result so the agent knows which PR and how it went.
 * Undefined when there is no prompt, no checks appeared, or the PR closed or merged.
 */
export function pullRequestWakePrompt(prompt: string | undefined, label: string, result: string): string | undefined {
  const lead =
    result === "passed" ? `Checks passed on ${label}.` :
    result === "failed" ? `Checks failed on ${label}.` :
    result === "approved" ? `${label} was approved.` :
    undefined;
  return lead && prompt && `${lead}\n\n${prompt}`;
}
