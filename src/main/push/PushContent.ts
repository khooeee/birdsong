/** What a push shows besides the badge; without an alert it only updates the badge. */
export type PushContent = {
  alert?: { title: string; body: string };
  /** Opened when the alert is tapped. */
  sessionId?: string;
  /** What fired this push; platforms may render a "reminder" or failed "cron" differently from a finished "turn". */
  kind?: "turn" | "reminder" | "cron";
  /** The reminder's id, so a platform can key its notification per reminder. */
  reminderId?: string;
};
