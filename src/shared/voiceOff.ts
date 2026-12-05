import type { VoiceStatus } from "./voiceStatus";

/** Voice before it has started anywhere. */
export const voiceOff: VoiceStatus = {
  state: "off",
  activity: "idle",
  error: null,
  peer: "desktop",
  sessionId: null,
  sessionTitle: null,
};
