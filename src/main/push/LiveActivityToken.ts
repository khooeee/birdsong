import { APNS_TOKEN, APNS_TOPIC } from "./PushDevice";

/** One running Live Activity's APNs push token on a phone, registered by the iOS app. */
export type LiveActivityToken = {
  /** The Birdsong session this activity shows. */
  sessionId: string;
  /** The activity's APNs token: lowercase hex. */
  token: string;
  sandbox: boolean;
  /** The app's bundle id; APNs pushes to an activity must target it. */
  topic: string;
};

/** One saved token, or null when it is malformed. */
export function parseLiveActivityToken(item: unknown): LiveActivityToken | null {
  if (!item || typeof item !== "object") return null;
  const { sessionId, token, sandbox, topic } = item as Record<string, unknown>;
  if (typeof sessionId !== "string" || !sessionId) return null;
  if (typeof token !== "string" || !APNS_TOKEN.test(token)) return null;
  if (typeof topic !== "string" || !APNS_TOPIC.test(topic)) return null;
  return { sessionId, token, sandbox: sandbox === true, topic };
}
