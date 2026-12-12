import type { Workflow } from "../../shared/workflow";
import { parseJsonEntries } from "../storage/parseJsonEntries";
import { parseWorkflow } from "./parseWorkflow";

/** Validate parsed workflows.json. Bad entries are skipped and described in `errors`. */
export function parseWorkflowsFile(document: unknown): { entries: Workflow[]; errors: string[] } {
  const names = new Set<string>();
  return parseJsonEntries(document, "workflows", (entry) => {
    const workflow = parseWorkflow(entry);
    const key = workflow.name.toLowerCase();
    if (names.has(key)) throw new Error(`another workflow is already named "${workflow.name}"`);
    names.add(key);
    return workflow;
  });
}
