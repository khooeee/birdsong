import type { WorkflowStep } from "../../shared/workflow";
import { stepsOnPath } from "./stepsOnPath";
import type { WorkflowNext } from "./WorkflowNext";

/**
 * The first step to run at or after `path`, among the steps of the group it is in. It skips Ifs that don't match
 * `outcome` and goes into the others. A Repeat starts at round 1, or pauses there if that round would run nothing.
 * `round` is that of the Repeat around `path`. Undefined when no step is left in the group.
 */
export function enterStep(
  steps: readonly WorkflowStep[], path: readonly number[], round: number | undefined, outcome: string | undefined,
): WorkflowNext | undefined {
  const parent = path.slice(0, -1);
  const group = stepsOnPath(steps, parent).at(-1);
  const list = group && "steps" in group ? group.steps : steps;
  for (let index = path.at(-1) ?? 0; index < list.length; index++) {
    const step = list[index]!;
    const at = [...parent, index];
    if (step.kind === "repeat") {
      return enterStep(steps, [...at, 0], 1, outcome) ?? { at: { path: at, round: 1 }, pause: "nothing ran" };
    }
    if (step.kind !== "if") return { at: { path: at, round } };
    if (outcome === undefined || !step.outcomes.includes(outcome)) continue;
    const inside = enterStep(steps, [...at, 0], round, outcome);
    if (inside) return inside;
  }
  return undefined;
}
