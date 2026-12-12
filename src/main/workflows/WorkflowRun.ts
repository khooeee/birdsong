import type { SessionSnooze } from "../../shared/sessionSnooze";
import type { Workflow } from "../../shared/workflow";
import type { WorkflowDone } from "../../shared/workflowProgress";
import type { WorkflowPosition } from "./WorkflowPosition";

/** A workflow running in a session, saved with it. Each step gets a new object, so late work from an old one is told apart. */
export interface WorkflowRun {
  /** The workflow as it was when the run started; later edits don't reach it. */
  workflow: Workflow;
  input: string;
  at: WorkflowPosition;
  /** The last step's result, for `{{previous}}`. */
  previous: string;
  /** The last outcome any step gave, for If steps. */
  outcome?: string;
  /** The pull request a result named last; waits watch it. */
  pullRequestUrl?: string;
  done: WorkflowDone[];

  /** The session doing the current step: the run's own, or one started for it. */
  sessionId: string;
  /** The turn the step's prompt opened. */
  turnId?: string;
  /** What the step's snooze waits for. */
  wait?: Extract<SessionSnooze, { kind: "time" | "pullRequest" }>;
  /** A submitted result awaiting the user's decision. The request ID survives a restart. */
  approval?: { requestId: string; result: string; outcome?: string };
  /** The step is being sent. Not kept across a restart. */
  starting?: boolean;
  /** Why the run is paused, until the user picks Retry, Skip or Stop. */
  error?: string;
  /** It paused at the Repeat `at` points to, which ran out of rounds or ran nothing in a round. */
  pausedAtRepeat?: boolean;
}
