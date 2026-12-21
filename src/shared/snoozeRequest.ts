import type { PullRequestSnoozeRequest } from "./pullRequestSnoozeRequest";

/** Input for a new snooze. The stored snooze may have additional resolved fields, such as a session title. */
export type SnoozeRequest =
  | { type: "manual"; inputs: { group: string } }
  | { type: "time"; inputs: { at: string } | { inMinutes: number } }
  | { type: "session"; inputs: { afterSessionId: string } }
  | { type: "github.issue"; inputs: { url: string } }
  | PullRequestSnoozeRequest;
