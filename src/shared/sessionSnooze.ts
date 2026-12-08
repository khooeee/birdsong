import type { PullRequestSnooze } from "./pullRequestSnooze";
import type { SessionFinishSnooze } from "./sessionFinishSnooze";

/** One of a session's pending snoozes: a time, a GitHub PR watch or another session, and what to send the agent when it ends. */
export interface SessionSnooze {
  /** Names the snooze for cancelling it; stable while it is pending. */
  id: string;
  /** A timed snooze's end, in epoch milliseconds. Exactly one of this, `pullRequest` or `afterSession` is set. */
  until?: number;
  pullRequest?: PullRequestSnooze;
  afterSession?: SessionFinishSnooze;
  prompt?: string;
}
