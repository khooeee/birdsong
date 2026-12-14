import { isRecord } from "../../shared/isRecord";
import { shellEnv } from "../shellEnv/shellEnv";
import { parseZonedReset } from "../usage/parseZonedReset";
import type { UsageLimitResolver } from "./UsageLimitResolver";

/** codex-acp's error code for a used-up plan, credit or spend limit. */
const QUOTA_EXCEEDED = -32003;

/**
 * codex-acp fails a quota-stopped turn with code -32003. Its data carries the exhausted meter's reset
 * once the adapter has read the account's limits; the message always ends with the local reset time.
 */
export const codexUsageLimitResume: UsageLimitResolver = (error) => {
  if (!isRecord(error) || error.code !== QUOTA_EXCEEDED) return null;
  const now = Date.now();
  const resetAt = meterResetAt(error.data)
    ?? (typeof error.message === "string" ? messageResetAt(error.message, now) : null);
  if (resetAt === null || resetAt <= now - 60_000) return null;
  return { resetAt, retryPrompt: false };
};

/** The exhausted meter's reset, an ISO timestamp. */
function meterResetAt(data: unknown): number | null {
  if (!isRecord(data) || typeof data.resetsAt !== "string") return null;
  const resetAt = Date.parse(data.resetsAt);
  return Number.isFinite(resetAt) ? resetAt : null;
}

/** "…try again at 11:59 PM." or "…try again at Dec 14th, 2026 9:00 AM.", in the CLI's time zone. */
function messageResetAt(message: string, now: number): number | null {
  const match = /\btry again at (?:(\w{3}) (\d{1,2})(?:st|nd|rd|th)?, (\d{4}) )?((?:[1-9]|1[0-2]):[0-5]\d (?:AM|PM))\.\s*$/i.exec(message);
  if (!match) return null;
  const [, month, day, year, time] = match;
  try {
    const localDate = new Intl.DateTimeFormat("en-US", {
      timeZone: shellEnv.current().TZ, month: "short", day: "numeric", year: "numeric",
    });
    // Codex omits the date only when the reset is today in the CLI's time zone.
    const date = month ? `${month} ${day}, ${year}` : localDate.format(now);
    const { timeZone } = localDate.resolvedOptions();
    const resetAt = parseZonedReset(`${date} at ${time} (${timeZone})`, now);
    if (resetAt === null || localDate.format(resetAt).toLowerCase() !== date.toLowerCase()) return null;
    return resetAt;
  } catch {
    return null;
  }
}
