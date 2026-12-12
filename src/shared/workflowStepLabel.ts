import { clipText } from "./clipText";
import type { WorkflowActionStep } from "./workflow";
import { WORKFLOW_WAITS } from "./workflowWaits";

/** A step in a few words for workflow summaries and history. */
export function workflowStepLabel(step: WorkflowActionStep): string {
  if (step.kind === "prompt") {
    // A line that is only {{input}} or {{previous}} says nothing about the step.
    const lines = step.prompt.split("\n").map((line) => line.trim()).filter(Boolean);
    return clipText(lines.find((line) => !/^\{\{\w+\}\}$/.test(line)) ?? lines[0] ?? "Prompt", 60);
  }
  if (step.until === "time") return `Snooze for ${step.minutes} ${step.minutes === 1 ? "minute" : "minutes"}`;
  return `Snooze until ${WORKFLOW_WAITS[step.until].label}`;
}
