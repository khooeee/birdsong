/** The user's answer to an AgentQuestion: values by field key, or skip. */
export type AgentQuestionReply =
  | { action: "accept"; content: Record<string, string | string[] | number | boolean> }
  | { action: "decline" };
