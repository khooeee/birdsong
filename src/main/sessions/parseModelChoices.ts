const KEYS = ["modelValue", "effortValue", "speedValue"] as const;

/** Keep ACP values opaque. The agent validates them when the session starts. */
export function parseModelChoices(input: Record<string, unknown>) {
  const choices: Partial<Record<(typeof KEYS)[number], string>> = {};
  for (const key of KEYS) {
    const value = input[key];
    if (value === undefined) continue;
    if (typeof value !== "string" || !value.trim()) throw new Error(`${key} must be a nonempty string`);
    choices[key] = value;
  }
  return choices;
}
