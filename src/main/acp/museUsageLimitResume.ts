import { formatAgentError } from "../../shared/formatAgentError";
import type { UsageLimitResolver } from "./UsageLimitResolver";

/** Muse ends a used-up window with "Subscription quota exhausted. Your usage window resets at 2026-12-21T00:01:40Z." */
export const museUsageLimitResume: UsageLimitResolver = (error) => {
  const match = /\bquota exhausted\b.*?\bresets at (\d{4}-\d\d-\d\dT[\d:.]+Z)/is.exec(formatAgentError(error));
  if (!match) return null;
  const resetAt = Date.parse(match[1]!);
  return { resetAt: Number.isFinite(resetAt) ? resetAt : null, retryPrompt: false };
};
