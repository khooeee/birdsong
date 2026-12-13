/** Error for the "turn voice off after idle minutes" setting, or null when `text` is a whole number of 1 or more. */
export function voiceIdleMinutesError(text: string): string | null {
  const value = Number(text);
  return Number.isInteger(value) && value >= 1 ? null : "Enter a whole number of minutes, 1 or more.";
}
