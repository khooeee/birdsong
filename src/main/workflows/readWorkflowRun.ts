import { isRecord } from "../../shared/isRecord";
import { legacySnooze } from "../sessions/legacySnooze";
import { readSessionSnooze } from "../storage/readSessionSnooze";
import { parseWorkflow } from "./parseWorkflow";
import { stepAt } from "./stepAt";
import type { WorkflowRun } from "./WorkflowRun";

/** A session's saved run; undefined when there is none or it no longer makes sense. */
export function readWorkflowRun(value: unknown): WorkflowRun | undefined {
  if (!isRecord(value)) return undefined;
  try {
    const { starting: _starting, wait: savedWait, ...run } = value as unknown as WorkflowRun;
    const workflow = parseWorkflow(run.workflow);
    stepAt(workflow.steps, run.at);
    // A wait saved before snoozes were tagged by kind has the old shape.
    const read = readSessionSnooze(savedWait) ?? legacySnooze(savedWait);
    const wait = read?.kind === "time" || read?.kind === "pullRequest" ? read : undefined;
    return { ...run, workflow, ...(wait && { wait }), done: Array.isArray(run.done) ? run.done : [] };
  } catch {
    return undefined;
  }
}
