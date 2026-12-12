import { isRecord } from "../../../shared/isRecord";
import type { UsageReading } from "../UsageReading";

/** Vibe's account read includes the organization's monthly allowance when visible to this login. */
export function parseVibeUsage(result: unknown): UsageReading {
  if (!isRecord(result) || !isRecord(result.account)) return { meters: [] };
  const { plan, budget } = result.account;
  const name = isRecord(plan) ? plan.title || plan.name : undefined;
  const planLabel = typeof name === "string" && name.trim() ? name.trim() : undefined;
  if (!isRecord(budget) || typeof budget.usagePercentage !== "number" || !Number.isFinite(budget.usagePercentage)) {
    return { plan: planLabel, meters: [] };
  }

  const reset = typeof budget.resetAt === "string" ? Date.parse(budget.resetAt) : NaN;
  return {
    plan: planLabel,
    meters: [{
      label: "Monthly organization usage",
      usedPercent: Math.max(0, Math.min(100, budget.usagePercentage)),
      resetsAt: Number.isFinite(reset) ? reset : null,
    }],
    notes: budget.paygEnabled === true ? ["Pay-as-you-go enabled"] : [],
  };
}
