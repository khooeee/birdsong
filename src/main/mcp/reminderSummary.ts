import type { Reminder } from "../../shared/reminder";

/** What an agent sees of a reminder; `mine` marks the caller's own. */
export function reminderSummary(reminder: Reminder, callerId: string) {
  return {
    id: reminder.id,
    dueAt: reminder.dueAt,
    message: reminder.message,
    ...(reminder.done ? { done: true, ...(reminder.triggeredAt ? { triggeredAt: reminder.triggeredAt } : {}) } : {}),
    ...(reminder.sessionId === callerId ? { mine: true } : reminder.sessionId ? { sessionId: reminder.sessionId } : {}),
  };
}
