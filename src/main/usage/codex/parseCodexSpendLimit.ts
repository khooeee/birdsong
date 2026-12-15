import { isRecord } from "../../../shared/isRecord";
import type { UsageMeter } from "../../../shared/usageMeter";

const decimal = /^\d+(?:\.\d+)?$/;
const usd = new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" });
const credits = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

/** Codex reports amounts as unrounded decimal strings, such as "15.131397008895874". */
export function parseCodexSpendLimit(value: unknown): UsageMeter | undefined {
  if (!isRecord(value)) return undefined;
  const { limit, used, remainingPercent, resetsAt, unit } = value;
  if (typeof used !== "string" || !decimal.test(used)) return undefined;
  const unlimited = limit === "unlimited";
  if (!unlimited && (typeof limit !== "string" || !decimal.test(limit))) return undefined;
  if (unit != null && unit !== "usd" && unit !== "credit") return undefined;
  const format = (amount: string) => (unit === "usd" ? usd : credits).format(Number(amount));
  const suffix = unit === "usd" ? "" : " credits";
  const detail = unlimited ? `${format(used)}${suffix} used · no cap` : `${format(used)} of ${format(limit)}${suffix} used`;
  return {
    label: "Monthly usage",
    usedPercent: !unlimited && typeof remainingPercent === "number" ? 100 - remainingPercent : null,
    resetsAt: typeof resetsAt === "number" && resetsAt > 0 ? resetsAt * 1000 : null,
    detail,
  };
}
