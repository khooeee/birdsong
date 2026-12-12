import type { PullRequestSnooze } from "./pullRequestSnooze";
import type { SessionFinishSnooze } from "./sessionFinishSnooze";

/**
 * A session's snooze: a time, a GitHub PR watch or another session to finish, told apart by `kind`, and what to send
 * the agent when it ends. A session has at most one; snoozing again replaces it.
 */
export type SessionSnooze = (
  | { kind: "time"; /** When it ends, in epoch milliseconds. */ until: number }
  | ({ kind: "pullRequest" } & PullRequestSnooze)
  | ({ kind: "session" } & SessionFinishSnooze)
) & { prompt?: string };
