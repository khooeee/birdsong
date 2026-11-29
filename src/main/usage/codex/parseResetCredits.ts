import { isRecord } from "../../../shared/isRecord";
import type { UsageResetCredit } from "../../../shared/usageResetCredit";

/** The unspent reset credits in a `rateLimitResetCredits` summary, in the order Codex lists them. */
export function parseResetCredits(summary: unknown): UsageResetCredit[] {
  if (!isRecord(summary) || !Array.isArray(summary.credits)) return [];
  return summary.credits.filter(isRecord).flatMap((credit) => {
    if (typeof credit.id !== "string" || credit.status !== "available" || typeof credit.expiresAt !== "number") return [];
    const title = typeof credit.title === "string" && credit.title ? credit.title : "Limit reset";
    return [{ id: credit.id, title, expiresAt: credit.expiresAt * 1000 }];
  });
}
