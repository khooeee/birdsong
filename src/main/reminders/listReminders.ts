import type { Reminder } from "../../shared/reminder";
import { loadReminders } from "./loadReminders";

/** Pending reminders, soonest first, triggered ones newest first, and any problems reading reminders.json. */
export async function listReminders(): Promise<{ reminders: Reminder[]; done: Reminder[]; errors: string[] }> {
  const { reminders, errors } = await loadReminders();
  const byDue = (a: Reminder, b: Reminder) => Date.parse(a.dueAt) - Date.parse(b.dueAt);
  const byTriggered = (a: Reminder, b: Reminder) =>
    Date.parse(b.triggeredAt ?? b.dueAt) - Date.parse(a.triggeredAt ?? a.dueAt);
  return {
    reminders: reminders.filter((reminder) => !reminder.done).toSorted(byDue),
    done: reminders.filter((reminder) => reminder.done).toSorted(byTriggered),
    errors,
  };
}
