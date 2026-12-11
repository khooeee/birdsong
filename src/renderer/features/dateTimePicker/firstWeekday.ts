type WeekInfoLocale = Intl.Locale & { getWeekInfo?: () => { firstDay: number } };

/** The day the user's locale starts a week on, numbered like `Date.getDay()`: 0 is Sunday. */
export function firstWeekday(): number {
  const locale = new Intl.Locale(navigator.language) as WeekInfoLocale;
  // Week info numbers Sunday 7.
  return (locale.getWeekInfo?.().firstDay ?? 7) % 7;
}
