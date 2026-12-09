import { isRecord } from "../../../shared/isRecord";
import type { UsageMeter } from "../../../shared/usageMeter";
import type { UsageReading } from "../UsageReading";

const PERIODS: Record<string, string> = { weekly: "Weekly", monthly: "Monthly" };

/** Statuses that mean the account has no plan window to draw. */
const NO_LIMIT: Record<string, string> = {
  managedByTeam: "Usage limits are managed by your team.",
  selfMetered: "Usage limits are managed by your team.",
  noBillingData: "No billing data available.",
  apiKey: "Usage is billed to an API key.",
  modelEndpoint: "Usage is billed by the model endpoint.",
};

/**
 * Reads `grok usage --json`: `{ status, plan, period, usedPercent, resetsAt, payAsYouGo, partialFailure }`.
 * A team-managed or key-billed account comes back as a note. Plain text is the same report without `--json`.
 */
export function parseGrokUsage(usage: unknown): UsageReading {
  if (typeof usage === "string") return fromText(usage);
  if (!isRecord(usage)) throw new Error("Grok returned no usage");
  const status = typeof usage.status === "string" ? usage.status : "ok";
  const closed = NO_LIMIT[status];
  if (closed) return { meters: [], notes: [closed] };
  if (status !== "ok") throw new Error("Grok returned no usage");

  const usedPercent = Number(usage.usedPercent);
  if (!Number.isFinite(usedPercent)) throw new Error("Grok returned no usage");
  const period = typeof usage.period === "string" ? usage.period : "";
  const meter: UsageMeter = {
    label: PERIODS[period] ?? (period || "Usage"),
    usedPercent,
    resetsAt: resetAt(usage),
  };
  const notes: string[] = [];
  const payg = paygNote(usage.payAsYouGo);
  if (payg) notes.push(payg);
  const failure = failureNote(usage.partialFailure);
  if (failure) notes.push(failure);
  return {
    plan: typeof usage.plan === "string" && usage.plan ? usage.plan : undefined,
    meters: [meter],
    notes,
  };
}

function fromText(text: string): UsageReading {
  const line = text.trim().split("\n").find((row) => row.trim()) ?? "";
  if (/managed by your team/i.test(line)) return { meters: [], notes: [NO_LIMIT.managedByTeam] };
  if (/no billing data/i.test(line)) return { meters: [], notes: [NO_LIMIT.noBillingData] };
  throw new Error(line || "Grok returned no usage");
}

function resetAt(usage: Record<string, unknown>): number | null {
  if (typeof usage.resetsAt === "string") {
    const ms = Date.parse(usage.resetsAt);
    if (Number.isFinite(ms)) return ms;
  }
  const ms = Number(usage.resetsAtMs);
  return Number.isFinite(ms) && ms > 0 ? ms : null;
}

function paygNote(value: unknown): string | undefined {
  if (!isRecord(value)) return undefined;
  const mode = typeof value.mode === "string" ? value.mode : "";
  const used = Number(value.usedCents);
  const limit = Number(value.limitCents);
  const spent = Number.isFinite(used) ? dollars(used) : undefined;
  if (mode === "limited" && spent && Number.isFinite(limit)) return `Pay as you go: ${spent} of ${dollars(limit)}`;
  if (mode === "unlimited") return spent && used > 0 ? `Pay as you go: ${spent}, unlimited` : "Pay as you go: unlimited";
  if (mode === "noPersonalLimit") return "No personal pay-as-you-go limit";
  if (spent && used > 0) return `Pay as you go: ${spent}`;
  return undefined;
}

function failureNote(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (isRecord(value) && typeof value.message === "string" && value.message.trim()) return value.message.trim();
  return undefined;
}

function dollars(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
