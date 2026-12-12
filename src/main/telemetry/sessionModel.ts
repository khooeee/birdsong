import type { Session } from "../../shared/session";

/** The session's model id. Claude's "default" names no model, so its display name stands in. */
export function sessionModel({ modelConfig }: Session): string | undefined {
  const value = modelConfig?.modelValue;
  return value && value !== "default" ? value : modelConfig?.model;
}
