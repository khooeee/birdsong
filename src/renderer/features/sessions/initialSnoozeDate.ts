import type { AppSettings } from "../../../shared/appSettings";

/** Where a new snooze's time picker starts: 24 hours ahead, or tomorrow at the next-day time when that is on. */
export function initialSnoozeDate(
  settings: Pick<AppSettings, "snoozeNextDayEnabled" | "snoozeNextDayTime">,
  now = new Date(),
): Date {
  if (!settings.snoozeNextDayEnabled) return new Date(now.getTime() + 24 * 60 * 60_000);

  const [hours, minutes] = settings.snoozeNextDayTime.split(":").map(Number);
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, hours, minutes);
}
