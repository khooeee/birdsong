import type { WorkflowProgress } from "../../shared/workflowProgress";
import { workflowStepLabel } from "../../shared/workflowStepLabel";
import type { ManagedSession } from "../sessions/ManagedSession";
import { sameSnoozeTrigger } from "../sessions/sameSnoozeTrigger";
import { stepAt } from "./stepAt";

/** A session's run as lists show it; undefined when it isn't running a workflow. */
export function workflowProgress(
  session: ManagedSession, sessions: ReadonlyMap<string, ManagedSession>,
): WorkflowProgress | undefined {
  const run = session.workflowRun;
  if (!run) return undefined;
  const { name, steps } = run.workflow;
  const step = stepAt(steps, run.at);
  const group = steps[run.at.step];
  const worker = sessions.get(run.sessionId);

  const error = run.error ?? (
    run.starting ? undefined :
    step.kind === "wait" && !session.snoozes?.some((snooze) => run.wait && sameSnoozeTrigger(snooze, run.wait))
      ? "The snooze was cancelled." :
    !worker ? "The session doing this step was closed." :
    undefined);
  const busy = run.starting || worker?.status === "running" || worker?.status === "connecting";
  return {
    name,
    step: run.at.step + 1,
    steps: steps.length,
    label: workflowStepLabel(step),
    round: run.at.round,
    rounds: group?.kind === "repeat" ? group.max : undefined,
    status: error ? "paused" : step.kind === "wait" ? "snoozed" : busy ? "working" : "waiting",
    error,
    sessionId: run.sessionId === session.id ? undefined : run.sessionId,
    done: run.done,
  };
}
