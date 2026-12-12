import type { AgentQuestionField } from "../../shared/agentQuestionField";
import { isRecord } from "../../shared/isRecord";

type Option = NonNullable<AgentQuestionField["options"]>[number];

/** `oneOf`/`anyOf` titled options, or plain `enum` values. */
function options(source: Record<string, unknown>): Option[] | null {
  const titled = Array.isArray(source.oneOf) ? source.oneOf : Array.isArray(source.anyOf) ? source.anyOf : null;
  if (titled) {
    return titled.filter(isRecord).filter((option) => typeof option.const === "string").map((option) => ({
      value: option.const as string,
      label: typeof option.title === "string" && option.title ? option.title : (option.const as string),
      ...(typeof option.description === "string" && option.description ? { description: option.description } : {}),
    }));
  }
  if (Array.isArray(source.enum)) {
    return source.enum.filter((value): value is string => typeof value === "string").map((value) => ({ value, label: value }));
  }
  return null;
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

/** One property of an elicitation form's JSON schema as a field; null for a type Birdsong cannot show. */
export function questionFieldFromProperty(key: string, property: unknown, required: boolean): AgentQuestionField | null {
  if (!isRecord(property)) return null;
  const base = { key, title: text(property.title), description: text(property.description), required };
  switch (property.type) {
    case "string": {
      const choices = options(property);
      return choices?.length ? { ...base, kind: "choice", options: choices } : { ...base, kind: "text" };
    }
    case "array": {
      const choices = isRecord(property.items) ? options(property.items) : null;
      return choices?.length ? { ...base, kind: "choice", options: choices, multiple: true } : null;
    }
    case "number":
    case "integer":
    case "boolean":
      return { ...base, kind: property.type };
    default:
      return null;
  }
}
