/** A date as a `datetime-local` input's value: local time to the minute, such as "2026-03-09T14:30". */
export function dateTimeInputValue(date: Date): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
