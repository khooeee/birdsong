import { isRecord } from "../../../shared/isRecord";
import type { UsageMeter } from "../../../shared/usageMeter";

export function parseCodexSpendLimit(value: unknown): UsageMeter | undefined {
  if (!isRecord(value)) return undefined;
  const { limit, used, remainingPercent, resetsAt, unit } = value;
  if (typeof used !== "string" || !/^\d+(?:\.\d+)?$/.test(used)) return undefined;
  const unlimited = limit === "unlimited";
  if (!unlimited && (typeof limit !== "string" || !/^\d+(?:\.\d+)?$/.test(limit))) return undefined;
  if (unit != null && unit !== "usd" && unit !== "credit") return undefined;
  const prefix = unit === "usd" ? "$" : "";
  const suffix = unit === "usd" ? "" : " credits";
  const detail = unlimited ? `${prefix}${used}${suffix} used · no cap` : `${prefix}${used} of ${prefix}${limit}${suffix} used`;
  return {
    label: "Monthly usage",
    usedPercent: !unlimited && typeof remainingPercent === "number" ? 100 - remainingPercent : null,
    resetsAt: typeof resetsAt === "number" && resetsAt > 0 ? resetsAt * 1000 : null,
    detail,
  };
}
