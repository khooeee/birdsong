import { isRecord } from "../../shared/isRecord";
import { shellEnv } from "../shellEnv/shellEnv";
import { parseZonedReset } from "../usage/parseZonedReset";
import type { UsageLimitResolver } from "./UsageLimitResolver";

/** Codex puts the reset time in the local-time message of a typed usageLimitExceeded error. */
export const codexUsageLimitResume: UsageLimitResolver = (error) => {
  const data = isRecord(error) ? error.data : null;
  if (!isRecord(data) || data.codexErrorInfo !== "usageLimitExceeded" || typeof data.message !== "string") return null;

  const match = /\btry again at (?:(\w{3}) (\d{1,2})(?:st|nd|rd|th)?, (\d{4}) )?((?:[1-9]|1[0-2]):[0-5]\d (?:AM|PM))\.\s*$/i.exec(data.message);
  if (!match) return null;
  const [, month, day, year, time] = match;
  const now = Date.now();
  try {
    const localDate = new Intl.DateTimeFormat("en-US", {
      timeZone: shellEnv.current().TZ, month: "short", day: "numeric", year: "numeric",
    });
    // Codex omits the date only when the reset is today in the CLI's time zone.
    const date = month ? `${month} ${day}, ${year}` : localDate.format(now);
    const { timeZone } = localDate.resolvedOptions();
    const resetAt = parseZonedReset(`${date} at ${time} (${timeZone})`, now);
    if (resetAt === null || resetAt <= now - 60_000 || localDate.format(resetAt).toLowerCase() !== date.toLowerCase()) {
      return null;
    }

    return { resetAt, retryPrompt: false };
  } catch {
    return null;
  }
};
