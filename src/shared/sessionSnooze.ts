import type { PullRequestSnooze } from "./pullRequestSnooze";
import type { SnoozePrompts } from "./snoozePrompts";

/** One of a session's pending snoozes: a time or a GitHub PR watch, and what to send the agent when it ends. */
export interface SessionSnooze {
  /** Names the snooze for cancelling it; stable while it is pending. */
  id: string;
  /** A timed snooze's end, in epoch milliseconds. Exactly one of this or `pullRequest` is set. */
  until?: number;
  pullRequest?: PullRequestSnooze;
  prompts?: SnoozePrompts;
}
