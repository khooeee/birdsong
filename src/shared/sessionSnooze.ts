import type { PullRequestSnooze } from "./pullRequestSnooze";
import type { SessionFinishSnooze } from "./sessionFinishSnooze";

type AutomaticTrigger =
  | { kind: "time"; /** When it ends, in epoch milliseconds. */ until: number }
  | ({ kind: "pullRequest" } & PullRequestSnooze)
  | ({ kind: "session" } & SessionFinishSnooze);

/** A session has at most one snooze. An automatic snooze can send a prompt when it ends. */
export type SessionSnooze =
  | (AutomaticTrigger & { prompt?: string })
  | { kind: "manual"; group: string; prompt?: never };
