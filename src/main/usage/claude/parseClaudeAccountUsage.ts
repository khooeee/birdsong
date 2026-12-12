import type { SDKControlGetUsageResponse } from "@anthropic-ai/claude-agent-sdk";
import { isRecord } from "../../../shared/isRecord";
import type { UsageMeter } from "../../../shared/usageMeter";
import type { UsageReading } from "../UsageReading";
import { parseClaudeSpend } from "./parseClaudeSpend";

function windowMeter(label: string, percent: unknown, reset: unknown): UsageMeter[] {
  if (typeof percent !== "number" || !Number.isFinite(percent)) return [];
  const timestamp = typeof reset === "string" ? Date.parse(reset) : NaN;
  return [{ label, usedPercent: percent, resetsAt: Number.isFinite(timestamp) ? timestamp : null }];
}

function windowMeters(limits: SDKControlGetUsageResponse["rate_limits"]): UsageMeter[] {
  if (!limits) return [];
  const rows = "limits" in limits ? limits.limits : undefined;
  if (Array.isArray(rows)) {
    return rows.filter(isRecord).flatMap((row) => {
      const scope = isRecord(row.scope) ? row.scope : {};
      const scopedTo = [scope.model, scope.surface].filter(isRecord)
        .map((entry) => entry.display_name).filter((name) => typeof name === "string" && name);
      let label: string;
      if (row.group === "session") label = "Session";
      else if (row.kind === "weekly_all") label = "Weekly (all models)";
      else if (row.group === "weekly" && scopedTo.length) label = "Weekly";
      else return [];
      return windowMeter(scopedTo.length ? `${label} (${scopedTo.join(", ")})` : label, row.percent, row.resets_at);
    });
  }
  const windows = {
    Session: limits.five_hour,
    "Weekly (all models)": limits.seven_day,
    "Weekly (Opus)": limits.seven_day_opus,
    "Weekly (Sonnet)": limits.seven_day_sonnet,
    "Weekly (OAuth apps)": limits.seven_day_oauth_apps,
  };
  return Object.entries(windows).flatMap(([label, row]) =>
    windowMeter(label, row?.utilization_precise ?? row?.utilization, row?.resets_at));
}

export function parseClaudeAccountUsage(report: SDKControlGetUsageResponse): UsageReading {
  const enterprise = report.subscription_type === "enterprise";
  const meters = windowMeters(report.rate_limits);
  const spend = parseClaudeSpend(report.rate_limits, enterprise ? "Monthly spend" : "Usage credits");
  if (spend) meters.push(spend);
  return {
    plan: enterprise ? "Enterprise" : undefined,
    meters,
    ...(enterprise && !spend ? { page: { url: "https://claude.ai/settings/usage", hint: "View your spend in Claude" } } : {}),
  };
}
