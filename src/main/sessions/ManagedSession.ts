import type { Session } from "../../shared/session";

/** Session state kept by the desktop process. */
export type ManagedSession = Session & {
  /** The refused message to retry at resumeAt (persisted in session meta). */
  resumePrompt?: string;
  /** Continue with switched agents; the next prompt carries the brief to the new one (persisted in session meta). */
  handoffPending?: true;
};
