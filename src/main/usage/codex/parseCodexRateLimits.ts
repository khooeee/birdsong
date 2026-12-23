import { isRecord } from "../../../shared/isRecord";
import type { UsageMeter } from "../../../shared/usageMeter";
import type { UsageReading } from "../UsageReading";
import { parseCodexSpendLimit } from "./parseCodexSpendLimit";
import { parseResetCredits } from "./parseResetCredits";
import { titleCase } from "./titleCase";
import { windowLabel } from "./windowLabel";

function limitMeters(limit: Record<string, unknown>): UsageMeter[] {
  const prefix = typeof limit.limitName === "string" && limit.limitName ? `${limit.limitName} ` : "";
  return [limit.primary, limit.secondary].filter(isRecord).map((window) => ({
    label: prefix + (typeof window.windowDurationMins === "number" ? windowLabel(window.windowDurationMins) : "Limit"),
    usedPercent: typeof window.usedPercent === "number" ? window.usedPercent : null,
    resetsAt: typeof window.resetsAt === "number" ? window.resetsAt * 1000 : null,
    // Only a single model's limit has a name.
    ...(prefix && { partial: true as const }),
  }));
}

/** Reads the result of Codex's `account/rateLimits/read`. */
export function parseCodexRateLimits(result: unknown): UsageReading {
  if (!isRecord(result)) throw new Error("Codex returned no rate limits");
  const primary = isRecord(result.rateLimits) ? result.rateLimits : undefined;
  const byId = isRecord(result.rateLimitsByLimitId) ? Object.values(result.rateLimitsByLimitId).filter(isRecord) : [];
  const limits = byId.length ? byId : primary ? [primary] : [];
  const snapshots = primary ? [primary, ...byId] : byId;
  const meters = limits.flatMap(limitMeters);
  const spend = snapshots.map((limit) => parseCodexSpendLimit(limit.individualLimit)).find((meter) => meter !== undefined);
  if (spend) meters.unshift(spend);

  const notes: string[] = [];
  const credits = snapshots.map((limit) => limit.credits).find(isRecord);
  if (credits?.hasCredits) {
    if (credits.unlimited) notes.push("Credits: unlimited");
    else if (typeof credits.balance === "string") notes.push(`Credits: ${credits.balance}`);
  }
  if (snapshots.some((limit) => limit.spendControlReached === true)) notes.push("Spend limit reached");

  const planType = snapshots.map((limit) => limit.planType).find((plan) => typeof plan === "string");
  const enterprise = planType === "ent26" || planType === "enterprise" || planType?.startsWith("enterprise_");
  return {
    plan: enterprise ? "Enterprise" : planType ? titleCase(planType) : undefined,
    meters,
    notes,
    resetCredits: parseResetCredits(result.rateLimitResetCredits),
    ...(enterprise && !spend ? { page: { url: "https://chatgpt.com/codex/settings/usage", hint: "View workspace usage in Codex" } } : {}),
  };
}
