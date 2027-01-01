import type { UsageMeter } from "../../../shared/usageMeter";
import { stripAnsi } from "../../../shared/stripAnsi";
import { clampPercent } from "../../../shared/clampPercent";
import type { UsageReading } from "../UsageReading";
import { parseDevinReset } from "./parseDevinReset";

const QUOTA = /^(Daily|Weekly|Monthly|Billing cycle)[^\d%]*(\d+(?:\.\d+)?)\s*%\s+(used|remaining)\b\s*[·•]?\s*(.*)$/i;
const BALANCE = /^Extra usage balance\s*:?\s*([$€£]\s*[\d,.]+)\s*$/i;

/** Read the account rows from Devin's terminal panel, retaining the newest copy after a redraw. */
export function parseDevinUsage(output: string, now = Date.now()): UsageReading {
  const plain = stripAnsi(output.replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, ""));
  const meters = new Map<string, UsageMeter>();
  for (const raw of plain.split(/[\r\n]+/)) {
    const line = raw.trim();
    const quota = QUOTA.exec(line);
    if (quota) {
      const [, period = "", value, basis, reset = ""] = quota;
      const amount = Number(value);
      if (!Number.isFinite(amount)) continue;
      const used = basis?.toLowerCase() === "remaining" ? 100 - amount : amount;
      const label = period.toLowerCase().replace(/^./, (first) => first.toUpperCase());
      meters.set(label, { label, usedPercent: clampPercent(used), resetsAt: parseDevinReset(reset, now) });
      continue;
    }

    const balance = BALANCE.exec(line)?.[1];
    if (balance) {
      const label = "Extra usage balance";
      meters.set(label, { label, usedPercent: null, resetsAt: null, detail: balance });
    }
  }
  return { meters: [...meters.values()] };
}
