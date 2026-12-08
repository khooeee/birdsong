/** A watch on another session that ends when that session finishes its work. */
export interface SessionFinishSnooze {
  sessionId: string;
  /** The watched session's title, first line only; lists refresh it while that session is open. */
  title: string;
}
