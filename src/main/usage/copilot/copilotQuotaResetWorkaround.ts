/** Copilot SDK issue 2619: some versions put the snapshot timestamp in resetDate. */
export function copilotQuotaResetWorkaround(value: unknown, now = Date.now()): number | null {
  const reset = typeof value === "string" ? Date.parse(value) : NaN;
  return reset > now ? reset : null;
}
