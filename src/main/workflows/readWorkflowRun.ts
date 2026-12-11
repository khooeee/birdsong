import { isRecord } from "../../shared/isRecord";
import { parseWorkflow } from "./parseWorkflow";
import { stepAt } from "./stepAt";
import type { WorkflowRun } from "./WorkflowRun";

/** A session's saved run; undefined when there is none or it no longer makes sense. */
export function readWorkflowRun(value: unknown): WorkflowRun | undefined {
  if (!isRecord(value)) return undefined;
  try {
    const { starting: _starting, ...run } = value as unknown as WorkflowRun;
    const workflow = parseWorkflow(run.workflow);
    stepAt(workflow.steps, run.at);
    return { ...run, workflow, done: Array.isArray(run.done) ? run.done : [] };
  } catch {
    return undefined;
  }
}
