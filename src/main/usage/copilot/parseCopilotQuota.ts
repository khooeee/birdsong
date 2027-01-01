import { isRecord } from "../../../shared/isRecord";
import type { UsageMeter } from "../../../shared/usageMeter";
import { clampPercent } from "../../../shared/clampPercent";
import type { UsageReading } from "../UsageReading";
import { copilotQuotaResetWorkaround } from "./copilotQuotaResetWorkaround";

const LABELS = {
  premium_interactions: "Premium requests",
  chat: "Chat",
  completions: "Completions",
};

/** The headless CLI's account-level quota snapshots. */
export function parseCopilotQuota(result: unknown): UsageReading {
  if (!isRecord(result) || !isRecord(result.quotaSnapshots)) return { meters: [] };

  const meters: UsageMeter[] = [];
  for (const [kind, name] of Object.entries(LABELS)) {
    const quota = result.quotaSnapshots[kind];
    if (!isRecord(quota) || quota.hasQuota === false || quota.isUnlimitedEntitlement === true || quota.entitlementRequests === -1) continue;
    const { remainingPercentage, usedRequests, entitlementRequests, tokenBasedBilling } = quota;
    const used = typeof usedRequests === "number" && Number.isFinite(usedRequests) && usedRequests >= 0 ? usedRequests : null;
    const cap = typeof entitlementRequests === "number" && Number.isFinite(entitlementRequests) && entitlementRequests > 0
      ? entitlementRequests
      : null;
    const usedPercent = typeof remainingPercentage === "number" && Number.isFinite(remainingPercentage)
      ? 100 - remainingPercentage
      : tokenBasedBilling !== true && used !== null && cap !== null ? 100 * used / cap : null;
    if (usedPercent === null) continue;

    const label = kind === "premium_interactions" && tokenBasedBilling === true ? "Monthly AI credits" : name;
    const detail = tokenBasedBilling !== true && used !== null && cap !== null
      ? `${used.toLocaleString()} of ${cap.toLocaleString()} used`
      : undefined;
    meters.push({
      label,
      usedPercent: clampPercent(usedPercent),
      resetsAt: copilotQuotaResetWorkaround(quota.resetDate),
      detail,
      // Editor completions; agents don't use them.
      ...(kind === "completions" && { partial: true as const }),
    });
  }
  return { meters };
}
