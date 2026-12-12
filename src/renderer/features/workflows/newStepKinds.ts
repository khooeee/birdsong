import type { WorkflowStep } from "../../../shared/workflow";

/** The kinds of step, in the order the editor offers them. */
export const newStepKinds: ReadonlyArray<{ kind: WorkflowStep["kind"]; label: string }> = [
  { kind: "prompt", label: "Prompt" },
  { kind: "wait", label: "Snooze" },
  { kind: "if", label: "If" },
  { kind: "repeat", label: "Repeat" },
];
