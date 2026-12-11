import type { Workflow } from "../../../shared/workflow";
import type { WorkflowsSnapshot } from "../../../shared/workflowsSnapshot";
import { useListEditor } from "../settings/useListEditor";

const read = () => window.birdsong.getWorkflows();
const write = (workflows: Workflow[], revision: string) => window.birdsong.saveWorkflows(workflows, revision);

/** The workflows in Settings. */
export function useWorkflowsEditor() {
  return useListEditor<Workflow, WorkflowsSnapshot>(read, write);
}
