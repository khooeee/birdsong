import type { WorkflowStep, WorkflowWaitStep } from "../../../shared/workflow";

/** A new, empty step of the given kind. */
export function newStep(kind: WorkflowStep["kind"], until?: WorkflowWaitStep["until"]): WorkflowStep | undefined {
  const id = crypto.randomUUID();
  switch (kind) {
    case "prompt": return { id, kind, prompt: "" };
    case "wait": return until && { id, kind, until, minutes: until === "time" ? 10 : undefined };
    case "if": return { id, kind, outcomes: [], steps: [] };
    case "repeat": return { id, kind, until: [], max: 5, steps: [] };
  }
}
