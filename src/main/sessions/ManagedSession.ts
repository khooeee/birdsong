import type { Session } from "../../shared/session";
import type { LegacyAgentMode } from "../acp/LegacyAgentMode";
import type { WorkflowRun } from "../workflows/WorkflowRun";

/** Session state kept by the desktop process. */
export type ManagedSession = Session & {
  legacyAgentMode?: LegacyAgentMode;
  /** The refused message to retry at resumeAt (persisted in session meta). */
  resumePrompt?: string;
  /** The Auto continue attempt moving the session to another agent (not persisted); clearing it calls that off. */
  autoContinue?: string;
  /** Continue with switched agents; the next prompt carries the brief to the new one (persisted in session meta). */
  handoffPending?: true;
  /** Explicit additions and removals, keyed by canonical URL (persisted in session meta). */
  pullRequestEdits?: Record<string, "added" | "removed">;
  /** The workflow it is running (persisted in session meta). */
  workflowRun?: WorkflowRun;
};
