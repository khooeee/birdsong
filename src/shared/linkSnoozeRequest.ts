import type { SnoozeRequest } from "./snoozeRequest";

/** Input for a new snooze picked from a GitHub pull request or issue link. */
export type LinkSnoozeRequest = Extract<SnoozeRequest, { inputs: { url: string } }>;
