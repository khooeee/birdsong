import type { Workflow } from "./workflow";

export interface WorkflowsSnapshot {
  workflows: Workflow[];
  revision: string;
  errors: string[];
}
