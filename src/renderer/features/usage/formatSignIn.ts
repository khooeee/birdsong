import type { AgentSignIn } from "../../../shared/agentSignIn";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** How urgent the login line is: `soon` within a week of the login ending, `urgent` within a day or once it has. */
type SignInTone = "dim" | "soon" | "urgent";

function timeLeft(ms: number): string {
  const days = Math.floor(ms / DAY_MS);
  if (days >= 2) return `${days} days`;
  const hours = Math.floor(ms / HOUR_MS);
  if (hours >= 2) return `${hours} hours`;
  const minutes = Math.max(1, Math.ceil(ms / MINUTE_MS));
  return minutes === 1 ? "1 minute" : `${minutes} minutes`;
}

/** "Login expires in 28 days · Jan 19" for an agent's login in Usage, or undefined when there's nothing to say. */
export function formatSignIn(signIn: AgentSignIn | undefined, now = Date.now()): { text: string; tone: SignInTone } | undefined {
  if (signIn?.state === "signedOut") return { text: "Signed out", tone: "urgent" };
  if (signIn?.state !== "signedIn") return undefined;
  if (signIn.endsAt === undefined) return { text: "Signed in · Expiry unknown", tone: "dim" };
  const left = signIn.endsAt - now;
  const when = new Date(signIn.endsAt).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    ...(left < 2 * DAY_MS ? { hour: "numeric", minute: "2-digit" } : {}),
  });
  if (left <= 0) return { text: `Login expired ${when}`, tone: "urgent" };
  const tone = left <= DAY_MS ? "urgent" : left <= 7 * DAY_MS ? "soon" : "dim";
  return { text: `Login expires in ${timeLeft(left)} · ${when}`, tone };
}
