import type { WorkflowStep } from "../../shared/workflow";
import { enterStep } from "./enterStep";
import { stepAt } from "./stepAt";
import { stepsOnPath } from "./stepsOnPath";
import type { WorkflowNext } from "./WorkflowNext";
import type { WorkflowPosition } from "./WorkflowPosition";

/**
 * Where a run goes when the step at `at` ends: a Repeat stops as soon as a step in it ends as one of its outcomes.
 * `ended` is that step's own outcome, and `last` the last one any step gave. Undefined finishes the run.
 */
export function nextPosition(
  steps: readonly WorkflowStep[], at: WorkflowPosition, ended: string | undefined, last: string | undefined,
): WorkflowNext | undefined {
  const outcome = ended ?? last;
  const groups = stepsOnPath(steps, at.path).slice(0, -1);
  const exit = groups.findIndex((group) => group.kind === "repeat" && ended !== undefined && group.until.includes(ended));
  // Leaving a Repeat leaves its rounds behind too.
  let path = exit < 0 ? at.path : at.path.slice(0, exit + 1);
  const round = exit < 0 ? at.round : undefined;
  while (path.length) {
    const next = enterStep(steps, [...path.slice(0, -1), path.at(-1)! + 1], round, outcome);
    if (next) return next;
    path = path.slice(0, -1);
    const group = path.length ? stepAt(steps, { path }) : undefined;
    if (group?.kind !== "repeat") continue;
    const nextRound = (round ?? 1) + 1;
    if (nextRound > group.max) return { at: { path, round: group.max }, pause: "out of rounds" };
    return enterStep(steps, [...path, 0], nextRound, outcome) ?? { at: { path, round: nextRound }, pause: "nothing ran" };
  }
  return undefined;
}
