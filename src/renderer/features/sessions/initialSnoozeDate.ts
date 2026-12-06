import type { AppSettings } from "../../../shared/appSettings";

export function initialSnoozeDate(
  snoozedUntil: number | undefined,
  settings: Pick<AppSettings, "snoozeNextDayEnabled" | "snoozeNextDayTime">,
  now = new Date(),
): Date {
  if (snoozedUntil !== undefined) return new Date(snoozedUntil);
  if (!settings.snoozeNextDayEnabled) return new Date(now.getTime() + 24 * 60 * 60_000);

  const [hours, minutes] = settings.snoozeNextDayTime.split(":").map(Number);
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, hours, minutes);
}
