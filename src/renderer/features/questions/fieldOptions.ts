import type { AgentQuestionField } from "../../../shared/agentQuestionField";

type Option = NonNullable<AgentQuestionField["options"]>[number];

const YES_NO: Option[] = [
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];

/** The rows the card offers for a field: its options, Yes and No for a yes/no, and none for typed answers. */
export function fieldOptions(field: AgentQuestionField): Option[] | null {
  if (field.kind === "boolean") return YES_NO;
  return field.kind === "choice" ? field.options ?? [] : null;
}
