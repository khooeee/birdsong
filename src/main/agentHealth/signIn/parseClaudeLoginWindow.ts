import type { CliRun } from "../../shellEnv/CliRun";
import { cliText } from "./cliText";

/**
 * When a Claude Code login could first end, from `claude auth status --text`; its JSON has only the last date.
 * The line reads "Sign-in ends: between 2027-01-16 and 2027-01-19 (…)" in UTC, then "any day now" once that window opens.
 */
export function parseClaudeLoginWindow(run: CliRun): number | undefined {
  const line = cliText(run).find((text) => /^Sign-in ends:/i.test(text));
  if (!line) return undefined;
  if (/any day now/i.test(line)) return Date.now();
  const from = /between (\d{4}-\d{2}-\d{2}) and/i.exec(line);
  const at = from ? Date.parse(from[1]!) : NaN;
  return Number.isFinite(at) ? at : undefined;
}
