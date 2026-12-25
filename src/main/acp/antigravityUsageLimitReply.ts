import type { UsageLimitReplyResolver } from "./UsageLimitReplyResolver";

/**
 * Antigravity ends a turn normally and replies with only its quota notice, as its own message:
 * "⚠ Individual quota reached. Please upgrade your subscription to increase your limits. Resets in 87h5m8s."
 * The whole reply must be the notice, so a reply that quotes it among other text is not a limit.
 */
const NOTICE = /^⚠ Individual quota reached\. Please upgrade your subscription to increase your limits\. Resets in (\S+)\.$/u;

/** A Go duration such as "87h5m8s", "2h0m0s", "4m0.5s" or "750ms". */
const DURATION = /^(?:(\d+)h)?(?:(\d+)m(?!s))?(?:(\d+(?:\.\d+)?)(s|ms|µs|us|ns))?$/u;
const UNIT_MS: Record<string, number> = { s: 1000, ms: 1, µs: 1e-3, us: 1e-3, ns: 1e-6 };

export const antigravityUsageLimitReply: UsageLimitReplyResolver = (turn) => {
  const reply = turn.assistant;
  const countdown = reply ? NOTICE.exec(reply.text.trim())?.[1] : undefined;
  const parts = countdown ? DURATION.exec(countdown) : null;
  if (!reply || !parts || !(parts[1] || parts[2] || parts[3])) return null;
  const [, hours = "0", minutes = "0", amount = "0", unit = "s"] = parts;
  // The countdown runs from when the notice arrived.
  const resetAt = reply.at + (Number(hours) * 60 + Number(minutes)) * 60_000 + Number(amount) * UNIT_MS[unit]!;
  // Nothing but the notice means Antigravity refused the prompt before doing any work.
  return { resetAt: Math.round(resetAt), retryPrompt: turn.events.every((event) => event.role === "system") };
};
