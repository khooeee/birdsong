import { clipText } from "./clipText";
import type { WorkflowActionStep } from "./workflow";
import { WORKFLOW_WAITS } from "./workflowWaits";

/** A step in a few words: its prompt's first line, or what it waits for. */
export function workflowStepLabel(step: WorkflowActionStep): string {
  if (step.kind === "prompt") {
    // A line that is only {{input}} or {{previous}} says nothing about the step.
    const lines = step.prompt.split("\n").map((line) => line.trim()).filter(Boolean);
    return clipText(lines.find((line) => !/^\{\{\w+\}\}$/.test(line)) ?? lines[0] ?? "Prompt", 60);
  }
  if (step.until === "time") return `Wait ${step.minutes} ${step.minutes === 1 ? "minute" : "minutes"}`;
  const { label } = WORKFLOW_WAITS[step.until];
  return `Wait until ${label[0]!.toLowerCase()}${label.slice(1)}`;
}
