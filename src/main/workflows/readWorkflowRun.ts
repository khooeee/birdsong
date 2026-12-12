import { isRecord } from "../../shared/isRecord";
import { legacySnooze } from "../sessions/legacySnooze";
import { readSessionSnooze } from "../storage/readSessionSnooze";
import { parseWorkflow } from "./parseWorkflow";
import { readWorkflowPosition } from "./readWorkflowPosition";
import { stepAt } from "./stepAt";
import type { WorkflowRun } from "./WorkflowRun";

/** A session's saved run; undefined when there is none or it no longer makes sense. */
export function readWorkflowRun(value: unknown): WorkflowRun | undefined {
  if (!isRecord(value)) return undefined;
  try {
    const {
      starting: _starting, replied: _replied, wait: savedWait, approval: savedApproval, outOfRounds, at: savedAt, ...run
    } = value;
    const workflow = parseWorkflow(run.workflow);
    const savedRun = run as unknown as WorkflowRun;
    const pausedAtRepeat = savedRun.pausedAtRepeat === true || outOfRounds === true || undefined;
    const at = readWorkflowPosition(savedAt, outOfRounds === true);
    const step = stepAt(workflow.steps, at);
    if (pausedAtRepeat ? step.kind !== "repeat" : "steps" in step) return undefined;
    const approval = step.kind === "prompt" && step.needsOk && isRecord(savedApproval) &&
      typeof savedApproval.requestId === "string" && typeof savedApproval.result === "string" && savedApproval.result.trim()
      ? {
        requestId: savedApproval.requestId,
        result: savedApproval.result,
        outcome: typeof savedApproval.outcome === "string" ? savedApproval.outcome : undefined,
      }
      : undefined;
    // A wait saved before snoozes were tagged by kind has the old shape.
    const read = readSessionSnooze(savedWait) ?? legacySnooze(savedWait);
    const wait = read?.kind === "time" || read?.kind === "pullRequest" ? read : undefined;
    return {
      ...savedRun, workflow, at, pausedAtRepeat, wait, approval, done: Array.isArray(run.done) ? run.done : [],
    };
  } catch {
    return undefined;
  }
}
