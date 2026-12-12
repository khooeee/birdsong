import type { AgentQuestionField } from "./agentQuestionField";

/** A form from an agent or a request from Birdsong to approve a workflow result. */
export interface AgentQuestion {
  requestId: string;
  /** Workflow approvals require an explicit decision. */
  kind?: "workflowApproval";
  /** The question itself, or a heading such as "Please answer the following questions." when there are several. */
  message: string;
  /** One step each, in the agent's order. */
  fields: AgentQuestionField[];
}
