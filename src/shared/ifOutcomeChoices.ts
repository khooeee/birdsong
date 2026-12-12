import type { WorkflowStep } from "./workflow";
import { workflowOutcomes } from "./workflowOutcomes";

/**
 * What an If at `path` can match, nearest first: what any step above it ends as, and inside a Repeat what any of its
 * steps ends as, since a round starts with the outcome the round before ended with.
 */
export function ifOutcomeChoices(steps: readonly WorkflowStep[], path: readonly number[]): string[] {
  const levels: { list: readonly WorkflowStep[]; index: number }[] = [];
  let list = steps;
  for (const index of path) {
    levels.push({ list, index });
    const step = list[index];
    list = step && "steps" in step ? step.steps : [];
  }
  const sources = levels.reverse().flatMap(({ list, index }, depth, outward) => {
    const around = outward[depth + 1];
    const above = list.slice(0, index).reverse();
    return around?.list[around.index]?.kind === "repeat" ? [...above, ...list.slice(index)] : above;
  });
  return workflowOutcomes(sources);
}
