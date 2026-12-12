import { randomUUID } from "node:crypto";
import { formatSnoozeTime } from "../../shared/formatSnoozeTime";
import { PULL_REQUEST_TYPES } from "../../shared/pullRequestTypes";
import type { WorkflowProgress } from "../../shared/workflowProgress";
import { workflowStepLabel } from "../../shared/workflowStepLabel";
import type { ManagedSession } from "../sessions/ManagedSession";
import { sameSnoozeTrigger } from "../sessions/sameSnoozeTrigger";
import { stepAt } from "./stepAt";
import { stepsOnPath } from "./stepsOnPath";
import type { WorkflowRun } from "./WorkflowRun";

// Each attempt, even a retry at the same position, gets a fresh run object. Keep IDs out of saved runs.
const actions = new WeakMap<WorkflowRun, { status: WorkflowProgress["status"]; id: string }>();

function actionId(run: WorkflowRun, status: WorkflowProgress["status"]): string | undefined {
  if (run.starting) return undefined;
  const last = actions.get(run);
  if (last?.status === status) return last.id;
  const id = randomUUID();
  actions.set(run, { status, id });
  return id;
}

function snoozingLabel(snooze: NonNullable<WorkflowRun["wait"]>): string {
  const until = snooze.kind === "time" ? formatSnoozeTime(snooze.until) : PULL_REQUEST_TYPES[snooze.condition].label;
  return `Snoozing until ${until}`;
}

/** A session's run as lists show it; undefined when it isn't running a workflow. */
export function workflowProgress(
  session: ManagedSession, sessions: ReadonlyMap<string, ManagedSession>,
): WorkflowProgress | undefined {
  const run = session.workflowRun;
  if (!run) return undefined;
  const { name, steps } = run.workflow;
  const step = stepAt(steps, run.at);
  const repeat = stepsOnPath(steps, run.at.path).find((around) => around.kind === "repeat");
  const worker = sessions.get(run.sessionId);
  const snooze = run.wait && session.snooze && sameSnoozeTrigger(session.snooze, run.wait) ? run.wait : undefined;

  const error = run.error ?? (
    run.starting ? undefined :
    step.kind === "wait" && !snooze ? "The snooze was cancelled." :
    !worker && !run.approval ? "The session doing this step was closed." :
    undefined);
  const busy = run.starting || worker?.status === "running" || worker?.status === "connecting";
  const status = error ? "paused" : run.approval ? "approval" : step.kind === "wait" ? "snoozed" : busy ? "working" : "waiting";
  return {
    name,
    step: run.at.path[0]! + 1,
    steps: steps.length,
    label: snooze && !error ? snoozingLabel(snooze) : workflowStepLabel(step),
    round: repeat && run.at.round,
    rounds: repeat?.kind === "repeat" ? repeat.max : undefined,
    status,
    actionId: actionId(run, status),
    ...(step.kind === "prompt" && step.needsOk && { requiresApproval: true }),
    error,
    sessionId: worker && worker.id !== session.id ? worker.id : undefined,
    done: run.done,
  };
}
