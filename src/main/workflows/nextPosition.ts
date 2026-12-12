import type { WorkflowStep } from "../../shared/workflow";
import { enterStep } from "./enterStep";
import type { WorkflowPosition } from "./WorkflowPosition";

/**
 * Where a run goes when the step at `at` ends: a Repeat stops as soon as a step in it ends as one of its outcomes.
 * `ended` is that step's own outcome, and `last` the last one any step gave. Undefined finishes the run.
 */
export function nextPosition(
  steps: readonly WorkflowStep[], at: WorkflowPosition, ended: string | undefined, last: string | undefined,
): WorkflowPosition | "out of rounds" | undefined {
  const group = steps[at.step];
  const after = () => enterStep(steps, at.step + 1, ended ?? last);
  if (!group || !("steps" in group)) return after();
  if (group.kind === "repeat" && ended !== undefined && group.until.includes(ended)) return after();
  const inner = (at.inner ?? 0) + 1;
  if (inner < group.steps.length) return { ...at, inner };
  if (group.kind === "if") return after();
  const round = (at.round ?? 1) + 1;
  return round > group.max ? "out of rounds" : { step: at.step, inner: 0, round };
}
