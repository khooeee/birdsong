/** One reminder. Pending until it fires, then kept with `done` so it does not fire again. */
export type Reminder = {
  id: string;
  /** ISO 8601 with a UTC offset. */
  dueAt: string;
  message: string;
  /** Session opened by the reminder notification, if any. */
  sessionId?: string;
  /** Set once the reminder has fired. */
  done?: true;
  /** ISO 8601 with a UTC offset; when it fired. */
  triggeredAt?: string;
};
