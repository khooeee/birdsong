import type { Reminder } from "../../shared/reminder";
import { updateReminders } from "./updateReminders";

/** Remove a reminder that already fired. Pending ones stay; cancel those instead. Returns the removed reminder, or undefined when none matches. */
export function deleteTriggeredReminder(id: string): Promise<Reminder | undefined> {
  return updateReminders((reminders) => {
    const match = reminders.find((reminder) => reminder.id === id && reminder.done);
    return [match ? reminders.filter((reminder) => reminder !== match) : reminders, match];
  });
}
