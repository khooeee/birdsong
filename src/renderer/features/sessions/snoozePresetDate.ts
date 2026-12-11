export type SnoozePreset = "day" | "week" | "month";

/**
 * A day, a week or a month from today, at `time`'s time of day. A month ahead is the same day of the month, or the
 * month's last day when it is shorter.
 */
export function snoozePresetDate(preset: SnoozePreset, time: Date, now = new Date()): Date {
  const [year, month, day] = [now.getFullYear(), now.getMonth(), now.getDate()];
  const [hours, minutes] = [time.getHours(), time.getMinutes()];
  if (preset !== "month") return new Date(year, month, day + (preset === "day" ? 1 : 7), hours, minutes);

  // Day 0 is the last day of the month before.
  const lastDay = new Date(year, month + 2, 0).getDate();
  return new Date(year, month + 1, Math.min(day, lastDay), hours, minutes);
}
