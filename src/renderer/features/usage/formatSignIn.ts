import type { AgentSignIn } from "../../../shared/agentSignIn";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** How urgent the login line is: `soon` within a week of the login ending, `urgent` within a day or once it could have. */
type SignInTone = "dim" | "soon" | "urgent";

function timeLeft(ms: number): string {
  const days = Math.floor(ms / DAY_MS);
  if (days >= 2) return `${days} days`;
  const hours = Math.floor(ms / HOUR_MS);
  if (hours >= 2) return `${hours} hours`;
  const minutes = Math.max(1, Math.ceil(ms / MINUTE_MS));
  return minutes === 1 ? "1 minute" : `${minutes} minutes`;
}

const NO_END_DATE = { renews: "Renews automatically", never: "Doesn't expire", unknown: "Expiry unknown" };

/** "Login expires in 25 days · Jan 15 – 18" for an agent's login in Usage, or undefined when there's nothing to say. */
export function formatSignIn(signIn: AgentSignIn | undefined, now = Date.now()): { text: string; tone: SignInTone } | undefined {
  if (signIn?.state === "signedOut") return { text: "Signed out", tone: "urgent" };
  if (signIn?.state !== "signedIn") return undefined;
  const { endsAt, endsFrom = endsAt } = signIn;
  if (endsAt === undefined || endsFrom === undefined) {
    return { text: `Signed in · ${NO_END_DATE[signIn.expiry ?? "unknown"]}`, tone: "dim" };
  }
  const dates = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
  if (endsAt <= now) return { text: `Login expired ${dates.format(endsAt)}`, tone: "urgent" };
  // Count down to the first date the login could end, so signing in by then is always in time.
  const left = endsFrom - now;
  if (left <= 0) return { text: `Login could expire any day · By ${dates.format(endsAt)}`, tone: "urgent" };
  const tone = left <= DAY_MS ? "urgent" : left <= 7 * DAY_MS ? "soon" : "dim";
  return { text: `Login expires in ${timeLeft(left)} · ${dates.formatRange(endsFrom, endsAt)}`, tone };
}
