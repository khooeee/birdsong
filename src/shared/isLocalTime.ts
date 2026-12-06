/** A local wall-clock time in 24-hour HH:mm format. */
export function isLocalTime(value: unknown): value is string {
  return typeof value === "string" && value.length === 5 && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}
