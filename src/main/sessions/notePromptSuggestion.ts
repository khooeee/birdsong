import { randomUUID } from "node:crypto";
import type { Session } from "../../shared/session";

/** Hold the agent's latest prediction on the session (`null` clears it). Returns whether it changed. */
export function notePromptSuggestion(session: Session, text: string | null): boolean {
  if ((session.promptSuggestion?.text ?? null) === text) return false;
  session.promptSuggestion = text === null ? undefined : { id: randomUUID(), text };
  return true;
}
