import { clipText } from "./clipText";
import { orList } from "./orList";
import type { WorkflowStep } from "./workflow";
import { WORKFLOW_WAITS } from "./workflowWaits";

/** A step in a few words for workflow summaries, history and the editor. */
export function workflowStepLabel(step: WorkflowStep): string {
  if (step.kind === "if") return step.outcomes.length ? `If last outcome is ${orList(step.outcomes)}` : "If · Choose an outcome";
  if (step.kind === "repeat") return step.until.length ? `Repeat until ${orList(step.until)}` : "Repeat · Choose an outcome";
  if (step.kind === "prompt") {
    // A line that is only {{input}} or {{previous}} says nothing about the step.
    const lines = step.prompt.split("\n").map((line) => line.trim()).filter(Boolean);
    return clipText(lines.find((line) => !/^\{\{\w+\}\}$/.test(line)) ?? lines[0] ?? "Prompt", 60);
  }
  if (step.until === "time") return `Snooze for ${step.minutes} ${step.minutes === 1 ? "minute" : "minutes"}`;
  return `Snooze until ${WORKFLOW_WAITS[step.until].label}`;
}
