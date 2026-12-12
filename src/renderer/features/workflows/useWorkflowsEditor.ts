import { useState } from "react";
import type { Workflow } from "../../../shared/workflow";
import type { WorkflowsSnapshot } from "../../../shared/workflowsSnapshot";
import { useListEditor } from "../settings/useListEditor";
import { importedWorkflowName } from "./importedWorkflowName";

const read = () => window.birdsong.getWorkflows();
const write = (workflows: Workflow[], revision: string) => window.birdsong.saveWorkflows(workflows, revision);

/** The workflows in Settings. */
export function useWorkflowsEditor() {
  const editor = useListEditor<Workflow, WorkflowsSnapshot>(read, write);
  const [newWorkflow, setNewWorkflow] = useState<Workflow>({ name: "", steps: [] });

  const add = (from: Workflow) => {
    setNewWorkflow(from);
    editor.edit(-1);
  };

  const importWorkflow = () => editor.run(async ({ workflows }) => {
    const workflow = await window.birdsong.importWorkflow();
    if (workflow) add({ ...workflow, name: importedWorkflowName(workflow.name, workflows) });
  });

  const exportWorkflow = (workflow: Workflow) => editor.run(() => window.birdsong.exportWorkflow(workflow));

  return { ...editor, newWorkflow, add, importWorkflow, exportWorkflow };
}
