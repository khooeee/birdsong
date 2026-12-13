import { requestClaudeUsage } from "./requestClaudeUsage";

type ClaudeLimitWindow = "five_hour" | "seven_day" | "seven_day_opus" | "seven_day_sonnet";

/** The next future reset of a Claude Code account limit. */
export async function readClaudeLimitReset(window: ClaudeLimitWindow): Promise<number | null> {
  const usage = await requestClaudeUsage();
  const resetAt = Date.parse(usage?.rate_limits?.[window]?.resets_at ?? "");
  return resetAt > Date.now() ? resetAt : null;
}
