import { isRecord } from "../../../shared/isRecord";
import { clampPercent } from "../../../shared/clampPercent";
import { nonBlankText } from "../../../shared/nonBlankText";
import type { UsageReading } from "../UsageReading";

/** Vibe's account read includes the organization's monthly allowance when visible to this login. */
export function parseVibeUsage(result: unknown): UsageReading {
  if (!isRecord(result) || !isRecord(result.account)) return { meters: [] };
  const { plan, budget } = result.account;
  const planLabel = isRecord(plan) ? nonBlankText(plan.title || plan.name)?.trim() : undefined;
  if (!isRecord(budget) || typeof budget.usagePercentage !== "number" || !Number.isFinite(budget.usagePercentage)) {
    return { plan: planLabel, meters: [] };
  }

  const reset = typeof budget.resetAt === "string" ? Date.parse(budget.resetAt) : NaN;
  return {
    plan: planLabel,
    meters: [{
      label: "Monthly organization usage",
      usedPercent: clampPercent(budget.usagePercentage),
      resetsAt: Number.isFinite(reset) ? reset : null,
    }],
    notes: budget.paygEnabled === true ? ["Pay-as-you-go enabled"] : [],
  };
}
