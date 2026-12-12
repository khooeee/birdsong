import type { PullRequestSnooze } from "./pullRequestSnooze";
import type { SessionFinishSnooze } from "./sessionFinishSnooze";

/**
 * A session's snooze and what to send the agent when it ends. A session has at most one; snoozing again replaces it.
 */
export type SessionSnooze = (
  | { kind: "time"; /** When it ends, in epoch milliseconds. */ until: number }
  | ({ kind: "pullRequest" } & PullRequestSnooze)
  | ({ kind: "session" } & SessionFinishSnooze)
  | { kind: "manual"; group: string }
) & { prompt?: string };
