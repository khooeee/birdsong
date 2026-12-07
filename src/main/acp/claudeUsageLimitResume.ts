import { isRecord } from "../../shared/isRecord";
import { formatAgentError } from "../../shared/formatAgentError";
import { claudeLimitResetAt } from "./claudeLimitResetAt";
import { readClaudeLimitReset } from "../usage/claude/readClaudeLimitReset";
import type { UsageLimitResolver } from "./UsageLimitResolver";

/** Resolve a Claude quota failure, including a refusal that contains only the window name. */
export const claudeUsageLimitResume: UsageLimitResolver = async (error) => {
  const message = formatAgentError(error).trim();
  const bare = /^(?:Internal error:\s*)?You've hit your (.+?) limit\.?$/iu.exec(message);
  const resetAt = reportedResetAt(error) ?? claudeLimitResetAt(message, Date.now())
    ?? (bare ? await readClaudeLimitReset(windowFor(bare[1])) : null);
  return resetAt === null ? null : { resetAt, retryPrompt: bare !== null };
};

/** claude-agent-acp attaches the turn's latest `rate_limit_event` to the error. */
function reportedResetAt(error: unknown): number | null {
  const data = isRecord(error) ? error.data : null;
  if (isRecord(data) && data.errorKind === "rate_limit" && isRecord(data.rateLimit)) {
    const { status, resetsAt } = data.rateLimit;
    // Only a rejected quota has a reset; a passing API 429 must not schedule a resume.
    if (status === "rejected" && typeof resetsAt === "number" && Number.isFinite(resetsAt)) {
      return resetsAt * 1000; // Claude Code reports epoch seconds.
    }
  }
  return null;
}

function windowFor(name: string): "five_hour" | "seven_day" | "seven_day_opus" | "seven_day_sonnet" {
  if (/opus/i.test(name)) return "seven_day_opus";
  if (/sonnet/i.test(name)) return "seven_day_sonnet";
  if (/week|7-day|seven/i.test(name)) return "seven_day";
  return "five_hour";
}
