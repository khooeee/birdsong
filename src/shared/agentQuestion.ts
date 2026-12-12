import type { AgentQuestionField } from "./agentQuestionField";

/**
 * A question an agent waits on, as one form: Claude's AskUserQuestion, Codex's request_user_input, Grok's
 * ask_question, or an MCP server's form. The user answers each field, or skips the whole question.
 */
export interface AgentQuestion {
  requestId: string;
  /** The question itself, or a heading such as "Please answer the following questions." when there are several. */
  message: string;
  /** One step each, in the agent's order. */
  fields: AgentQuestionField[];
}
