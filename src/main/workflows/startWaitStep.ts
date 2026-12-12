import type { WorkflowWaitStep } from "../../shared/workflow";
import type { ManagedSession } from "../sessions/ManagedSession";
import type { SessionSnoozes } from "../sessions/SessionSnoozes";
import type { WorkflowRun } from "./WorkflowRun";

/** Snooze the workflow's session for a wait step. A pull request that is already there ends the snooze at once. */
export async function startWaitStep(
  snoozes: Pick<SessionSnoozes, "snooze" | "snoozeForPullRequest">,
  session: ManagedSession, run: WorkflowRun, step: WorkflowWaitStep,
): Promise<void> {
  // Note what the run waits for first, since the snooze can end before the call returns.
  if (step.until === "time") {
    const until = Date.now() + Math.round((step.minutes ?? 0) * 60_000);
    run.wait = { kind: "time", until };
    await snoozes.snooze(session.id, new Date(until).toISOString());
    return;
  }
  // The session lists the pull request it mentioned last first.
  const url = run.pullRequestUrl ?? session.pullRequestUrls?.[0];
  if (!url) throw new Error("No pull request to wait for. Add one to this session, then retry.");
  run.wait = { kind: "pullRequest", url, condition: step.until };
  await snoozes.snoozeForPullRequest(session.id, url, step.until, undefined, false);
}
