import type { CreateSessionInput } from "../../shared/createSessionInput";
import type { Workflow } from "../../shared/workflow";
import { getAppSettings } from "../appSettings";
import { BIRDSONG_SERVER_NAME } from "../mcp/birdsongServerName";
import { WorkflowsStore } from "./WorkflowsStore";

/** The workflow a session asks for, if any; throws when it can't run there. */
export async function checkWorkflowInput(
  { workflow, mcpServersOff }: Pick<CreateSessionInput, "workflow" | "mcpServersOff">,
): Promise<Workflow | undefined> {
  if (!workflow) return undefined;
  // Agents end steps with Birdsong's finish_step tool.
  if ((mcpServersOff ?? getAppSettings().lastMcpServersOff).includes(BIRDSONG_SERVER_NAME)) {
    throw new Error(`Workflows need the ${BIRDSONG_SERVER_NAME} MCP server. Turn it on to run one.`);
  }
  return new WorkflowsStore().find(workflow);
}
