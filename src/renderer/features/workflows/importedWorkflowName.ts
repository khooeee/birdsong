import type { Workflow } from "../../../shared/workflow";

/** Use the same case-insensitive comparison as the saved workflow list. */
export function importedWorkflowName(name: string, workflows: readonly Workflow[]): string {
  const taken = new Set(workflows.map((workflow) => workflow.name.toLowerCase()));
  let candidate = name;
  for (let suffix = 2; taken.has(candidate.toLowerCase()); suffix++) {
    candidate = `${name} (${suffix})`;
  }
  return candidate;
}
