import type { Workflow } from "../../shared/workflow";
import type { WorkflowsSnapshot } from "../../shared/workflowsSnapshot";
import { JsonListStore } from "../storage/JsonListStore";
import { workflowsPath } from "../storage/userDataPaths";
import { parseWorkflowsFile } from "./parseWorkflowsFile";

/** The saved workflows, in settings/workflows.json. */
export class WorkflowsStore {
  private readonly list = new JsonListStore(workflowsPath(), "workflows", parseWorkflowsFile);

  async read(): Promise<WorkflowsSnapshot> {
    const { entries, ...rest } = await this.list.read();
    return { workflows: entries, ...rest };
  }

  async save(workflows: Workflow[], revision: string): Promise<WorkflowsSnapshot> {
    const { entries, ...rest } = await this.list.save(workflows, revision);
    return { workflows: entries, ...rest };
  }

  /** New Session can only offer or run workflows from a valid file. */
  async available(): Promise<Workflow[]> {
    const { workflows, errors } = await this.read();
    if (errors.length) throw new Error(`workflows.json needs fixing: ${errors.join("; ")}`);
    return workflows;
  }

  /** The workflow with this name, ignoring case; throws when there is none. */
  async find(name: string): Promise<Workflow> {
    const workflows = await this.available();
    const found = workflows.find((workflow) => workflow.name.toLowerCase() === name.trim().toLowerCase());
    if (!found) throw new Error(`Workflow not found: ${name}`);
    return found;
  }
}
