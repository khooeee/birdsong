import type { WorkflowStep } from "../../../shared/workflow";

/** Shown in the picker and the inspector. `canNestGroup` says which groups can go where. */
export const newStepKinds: ReadonlyArray<{
  kind: WorkflowStep["kind"];
  label: string;
  hint: string;
}> = [
  { kind: "prompt", label: "Prompt", hint: "Give an agent a task." },
  { kind: "wait", label: "Snooze", hint: "Wait for a timer or a GitHub event." },
  { kind: "if", label: "If", hint: "Run steps only when the last outcome matches." },
  { kind: "repeat", label: "Repeat", hint: "Loop over steps until one returns the chosen outcome." },
];
