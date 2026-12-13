import { isRecord } from "../../../shared/isRecord";
import type { UsageMeter } from "../../../shared/usageMeter";

function amount(minor: unknown, exponent: unknown): number | null {
  if (typeof minor !== "number" || !Number.isFinite(minor) || minor < 0) return null;
  if (typeof exponent !== "number" || !Number.isInteger(exponent) || exponent < 0 || exponent > 20) return null;
  return minor / 10 ** exponent;
}

function formatSpend(used: number, cap: number | null, currency: unknown, label: string): UsageMeter | undefined {
  if (typeof currency !== "string" || !/^[A-Z]{3}$/i.test(currency)) return undefined;
  const money = new Intl.NumberFormat(undefined, { style: "currency", currency });
  return {
    label,
    usedPercent: cap !== null && cap > 0 ? (used / cap) * 100 : null,
    resetsAt: null,
    detail: cap === null ? `${money.format(used)} used` : `${money.format(used)} of ${money.format(cap)} used`,
  };
}

/** Claude Code passes the backend's spend summary through its structured usage response. */
export function parseClaudeSpend(limits: unknown, label: string): UsageMeter | undefined {
  if (!isRecord(limits)) return undefined;
  const { spend, extra_usage: extra } = limits;
  if (isRecord(spend) && spend.enabled !== false && isRecord(spend.used)) {
    const { currency, amount_minor, exponent } = spend.used;
    const used = amount(amount_minor, exponent);
    const limit = isRecord(spend.limit) && spend.limit.currency === currency
      ? amount(spend.limit.amount_minor, spend.limit.exponent)
      : null;
    if (used !== null && (limit !== null || spend.limit === null)) {
      const meter = formatSpend(used, limit, currency, label);
      if (meter) return meter;
    }
  }

  if (!isRecord(extra) || extra.is_enabled !== true) return undefined;
  const exponent = extra.decimal_places ?? 2;
  const used = amount(extra.used_credits, exponent);
  if (used === null) return undefined;
  return formatSpend(used, amount(extra.monthly_limit, exponent), extra.currency ?? "USD", label);
}
