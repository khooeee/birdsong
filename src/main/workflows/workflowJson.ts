import { isRecord } from "../../shared/isRecord";
import type { Workflow } from "../../shared/workflow";
import { parseWorkflow } from "./parseWorkflow";

// Omit ids on both paths so even hand-edited files get fresh ids for every step.
function withoutIds(key: string, value: unknown) {
  return key === "id" ? undefined : value;
}

/** A single portable workflow, separate from the list in settings/workflows.json. */
export const workflowJson = {
  parse(text: string): Workflow {
    let value: unknown;
    try {
      value = JSON.parse(text, withoutIds);
    } catch {
      throw new Error("The workflow file contains invalid JSON.");
    }
    if (!isRecord(value) || "workflows" in value) {
      throw new Error("Choose a JSON file containing a single workflow with a name and steps.");
    }
    return parseWorkflow(value);
  },

  stringify(workflow: Workflow): string {
    return `${JSON.stringify(parseWorkflow(workflow), withoutIds, 2)}\n`;
  },
};
