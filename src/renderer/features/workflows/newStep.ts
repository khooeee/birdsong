import type { WorkflowActionStep, WorkflowStep } from "../../../shared/workflow";

/** A new step, optionally wrapping existing actions in a group. */
export function newStep(kind: WorkflowStep["kind"], steps: WorkflowActionStep[] = []): WorkflowStep {
  const id = crypto.randomUUID();
  switch (kind) {
    case "prompt": return { id, kind, prompt: "" };
    case "wait": return { id, kind, until: "checks" };
    case "if": return { id, kind, outcome: "", steps };
    case "repeat": return { id, kind, until: "", max: 5, steps };
  }
}
