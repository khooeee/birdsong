import type { PullRequestSnooze } from "../../shared/pullRequestSnooze";
import type { SnoozePrompts } from "../../shared/snoozePrompts";

function text(raw: Record<string, unknown>, key: keyof SnoozePrompts, field: string): string | undefined {
  const value = raw[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw new Error(`${field} must be a string`);
  return value.trim() || undefined;
}

/**
 * Trims a snooze's wake prompts and drops empty ones. Older checks snoozes can still supply prompts by result.
 * Errors name the control API and MCP fields.
 */
export function cleanSnoozePrompts(
  raw: unknown,
  trigger: "time" | PullRequestSnooze["condition"],
): SnoozePrompts | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== "object") throw new Error("Snooze prompts must be an object");
  const fields = raw as Record<string, unknown>;
  const prompt = text(fields, "prompt", "prompt");
  const ifPassed = text(fields, "ifPassed", "promptIfPassed");
  const ifFailed = text(fields, "ifFailed", "promptIfFailed");
  if (ifPassed || ifFailed) {
    if (trigger !== "checks") throw new Error("promptIfPassed and promptIfFailed only apply to a checks snooze; use prompt.");
    if (prompt) throw new Error("Use prompt by itself or supply the legacy prompts by result.");
  }
  const prompts = { ...(prompt && { prompt }), ...(ifPassed && { ifPassed }), ...(ifFailed && { ifFailed }) };
  return Object.keys(prompts).length ? prompts : undefined;
}
