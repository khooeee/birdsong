import type { SnoozeType } from "./snoozeTypes";

/** Input for a new snooze. The stored snooze may have additional resolved fields, such as a session title. */
export type SnoozeRequest =
  | { type: "manual"; inputs: { group: string } }
  | { type: "time"; inputs: { at: string } | { inMinutes: number }; prompt?: string }
  | { type: "session"; inputs: { afterSessionId: string }; prompt?: string }
  | {
    type: Extract<SnoozeType, { kind: "pullRequest" }>["type"];
    inputs: { url: string };
    rememberPullRequest?: boolean;
    prompt?: string;
  };
