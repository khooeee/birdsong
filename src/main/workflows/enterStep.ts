import type { WorkflowStep } from "../../shared/workflow";
import type { WorkflowPosition } from "./WorkflowPosition";

/** The first position at or after top-level step `index`, skipping Ifs that don't match; undefined at the end. */
export function enterStep(
  steps: readonly WorkflowStep[], index: number, outcome: string | undefined,
): WorkflowPosition | undefined {
  for (let step = index; step < steps.length; step++) {
    const next = steps[step]!;
    if (next.kind === "repeat") return { step, inner: 0, round: 1 };
    if (next.kind !== "if") return { step };
    if (outcome !== undefined && next.outcomes.includes(outcome)) return { step, inner: 0 };
  }
  return undefined;
}
