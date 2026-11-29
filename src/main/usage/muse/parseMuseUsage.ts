import { isRecord } from "../../../shared/isRecord";
import type { UsageReading } from "../UsageReading";
import type { MuseAllowanceWindow, MuseUsage } from "./MuseUsage";

/** Reads `muse usage --json`: `{ allowance: { tier, window, weekly } | null, reason, hint }`. */
export function parseMuseUsage(usage: unknown): UsageReading {
  if (!isRecord(usage)) throw new Error("Muse returned no usage");
  const report = usage as unknown as MuseUsage;
  const allowance = report.allowance;
  if (!allowance || !isRecord(allowance)) {
    return { meters: [], notes: [report.hint ?? report.reason ?? "Muse Code reported no allowance"] };
  }
  return {
    plan: typeof allowance.tier === "string" ? allowance.tier : undefined,
    meters: [
      meter("5-hour window", allowance.window),
      meter("Weekly", allowance.weekly),
    ],
  };
}

function meter(label: string, window: MuseAllowanceWindow | undefined) {
  if (!window || !Number.isFinite(window.usedPercent)) throw new Error("Muse returned no usage window");
  return { label, usedPercent: window.usedPercent, resetsAt: window.resetsAtMs };
}
