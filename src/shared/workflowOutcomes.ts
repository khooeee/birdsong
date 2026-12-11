import type { WorkflowStep } from "./workflow";
import { WORKFLOW_WAITS } from "./workflowWaits";

/** Everything these steps can end as, each once. */
export function workflowOutcomes(steps: readonly WorkflowStep[]): string[] {
  const outcomes = steps.flatMap((step): readonly string[] => {
    if (step.kind === "prompt") return step.outcomes ?? [];
    if (step.kind === "wait") return WORKFLOW_WAITS[step.until].outcomes;
    return workflowOutcomes(step.steps);
  });
  return [...new Set(outcomes)];
}
