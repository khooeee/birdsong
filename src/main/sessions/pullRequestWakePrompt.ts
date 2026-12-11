import type { PullRequestSnooze } from "../../shared/pullRequestSnooze";

/**
 * The prompt a pull request snooze sends when it ends, led by the result so the agent knows which PR and how it went.
 * Undefined when there is no prompt, no checks appeared, or the PR closed or merged while waiting for something else.
 */
export function pullRequestWakePrompt(
  prompt: string | undefined, label: string, result: string, condition?: PullRequestSnooze["condition"],
): string | undefined {
  const merge = condition === "merge";
  const commitStatus = condition === "commitStatus";
  const lead =
    commitStatus && result === "passed" ? `Commit status succeeded on ${label}.` :
    commitStatus && result === "failed" ? `Commit status failed on ${label}.` :
    result === "passed" ? `Checks passed on ${label}.` :
    result === "failed" ? `Checks failed on ${label}.` :
    result === "approved" ? `${label} was approved.` :
    merge && result === "merged" ? `${label} was merged.` :
    merge && result === "closed" ? `${label} was closed without merging.` :
    undefined;
  return lead && prompt && `${lead}\n\n${prompt}`;
}
