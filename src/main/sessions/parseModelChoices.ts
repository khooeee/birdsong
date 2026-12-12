/** Keep ACP values opaque. The agent validates them when the session starts. */
export function parseModelChoices({ modelValue, effortValue }: Record<string, unknown>) {
  if (modelValue !== undefined && (typeof modelValue !== "string" || !modelValue.trim())) {
    throw new Error("modelValue must be a nonempty string");
  }
  if (effortValue !== undefined && (typeof effortValue !== "string" || !effortValue.trim())) {
    throw new Error("effortValue must be a nonempty string");
  }
  return { modelValue, effortValue };
}
