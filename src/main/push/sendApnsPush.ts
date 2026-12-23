import { postApns, type ApnsResult } from "./apnsPost";
import type { PushContent } from "./PushContent";

export type { ApnsResult } from "./apnsPost";

type ApnsPush = PushContent & {
  token: string;
  sandbox: boolean;
  /** The phone's bundle id. The APNs key's team must be the team that signed that app. */
  topic: string;
  jwt: string;
  /** The app icon's count; 0 clears it, absent leaves it. */
  badge?: number;
};

/** One alert push to one device. */
export function sendApnsPush(input: ApnsPush): Promise<ApnsResult> {
  const { alert, badge, sessionId, kind } = input;
  return postApns({
    token: input.token,
    sandbox: input.sandbox,
    topic: input.topic,
    jwt: input.jwt,
    pushType: "alert",
    body: { aps: { badge, ...(alert && { alert, sound: "default" }) }, sessionId, kind },
  });
}
