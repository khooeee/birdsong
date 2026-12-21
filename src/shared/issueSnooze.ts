/** A GitHub issue watch that pins the session when anything on the issue changes. */
export interface IssueSnooze {
  url: string;
  /** Display text on session payloads. */
  label?: string;
  /** When the issue had last changed as the snooze was set, in ISO 8601. A later change wakes the session. */
  seenAt: string;
}
