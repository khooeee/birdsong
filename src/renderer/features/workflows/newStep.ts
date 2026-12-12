import type { WorkflowStep } from "../../../shared/workflow";

/** A blank step of a kind, as the editor's Add buttons make it. */
export function newStep(kind: WorkflowStep["kind"]): WorkflowStep {
  const id = crypto.randomUUID();
  switch (kind) {
    case "prompt": return { id, kind, prompt: "" };
    case "wait": return { id, kind, until: "checks" };
    case "if": return { id, kind, outcome: "", steps: [] };
    case "repeat": return { id, kind, until: "", max: 5, steps: [] };
  }
}
