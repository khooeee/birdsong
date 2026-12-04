import { isRecord } from "../../shared/isRecord";
import { formatAgentError } from "../../shared/formatAgentError";
import { claudeSessionLimitResetAt } from "./claudeSessionLimitResetAt";
import { readClaudeFiveHourReset } from "../usage/claude/readClaudeFiveHourReset";
import type { UsageLimitResolver } from "./UsageLimitResolver";

/** Resolve a Claude quota failure, including a refusal that contains only the window name. */
export const claudeUsageLimitResume: UsageLimitResolver = async (error) => {
  const message = formatAgentError(error).trim();
  const retryPrompt = /^(?:Internal error:\s*)?You've hit your 5-hour limit\.?$/iu.test(message);
  const resetAt = reportedResetAt(error) ?? claudeSessionLimitResetAt(message, Date.now())
    ?? (retryPrompt ? await readClaudeFiveHourReset() : null);
  return resetAt === null ? null : { resetAt, retryPrompt };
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
