import type { IssueSnooze } from "./issueSnooze";
import type { PullRequestSnooze } from "./pullRequestSnooze";
import type { SessionFinishSnooze } from "./sessionFinishSnooze";

/** What a snoozed session waits for. A session has at most one snooze. */
export type SessionSnooze =
  | { kind: "time"; /** When it ends, in epoch milliseconds. */ until: number }
  | ({ kind: "pullRequest" } & PullRequestSnooze)
  | ({ kind: "issue" } & IssueSnooze)
  | ({ kind: "session" } & SessionFinishSnooze)
  | { kind: "manual"; group: string };
