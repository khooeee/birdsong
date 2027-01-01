/** `value` when it is text with something other than white space in it, untrimmed; otherwise undefined. */
export function nonBlankText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}
