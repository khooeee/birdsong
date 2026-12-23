import { postApns, type ApnsResult } from "./apnsPost";

/** The `content-state` keys the widget decodes; they must match `SessionActivityAttributes.ContentState`. */
export type LiveActivityContentState = {
  title: string;
  /** Working, Connecting, Needs you, Finished or Failed. */
  status: string;
  /** The workflow step, or the agent name when there is none. */
  detail: string;
  needsYou: boolean;
  /** When the current turn started, seconds since 1970; the widget counts up from it. */
  startedAt: number;
};

/**
 * One push to one Live Activity. APNs delivers it as `apns-push-type: liveactivity`; the payload carries the
 * new content state inside `aps`, and `event: "end"` retires the activity after showing the final state.
 */
export function sendLiveActivityPush(input: {
  token: string;
  sandbox: boolean;
  topic: string;
  jwt: string;
  event: "update" | "end";
  state: LiveActivityContentState;
}): Promise<ApnsResult> {
  return postApns({
    token: input.token,
    sandbox: input.sandbox,
    topic: input.topic,
    jwt: input.jwt,
    pushType: "liveactivity",
    body: {
      aps: {
        timestamp: Math.floor(Date.now() / 1000),
        event: input.event,
        "content-state": input.state,
      },
    },
  });
}
