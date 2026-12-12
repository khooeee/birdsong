/** One thing an agent asks for: a pick from options, or a value the user types. */
export interface AgentQuestionField {
  /** The form key its answer goes under. */
  key: string;
  kind: "choice" | "text" | "number" | "integer" | "boolean";
  /** A short label, such as Claude's header chip or Codex's question. */
  title?: string;
  /** The question or a hint. */
  description?: string;
  /** For `choice`: what the user can pick; `value` is what the agent receives. */
  options?: Array<{ value: string; label: string; description?: string }>;
  /** For `choice`: the user can pick several. */
  multiple?: boolean;
  /** For `choice`: the form key of a text field that takes an answer in the user's own words. */
  otherKey?: string;
  /** For `choice`: the option the agent expects picked when the user types their own answer (Codex). */
  otherValue?: string;
  /** The agent needs an answer to accept the form. */
  required?: boolean;
}
