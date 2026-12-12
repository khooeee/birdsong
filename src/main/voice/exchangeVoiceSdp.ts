import { isRecord } from "../../shared/isRecord";
import { inworldRequest } from "./inworldRequest";
import { VOICE_TTS_MODEL } from "./voiceTtsModel";

// Inworld locks conversational TTS when the call opens. Send it with the offer so each new call
// has its own audio context. Apply user settings after the sideband attaches to catch validation errors.
const initialSession = {
  type: "realtime",
  audio: { output: { model: VOICE_TTS_MODEL } },
  providerData: {
    tts: { conversational: true, delivery_mode: "CREATIVE", steering_handling: "emit_once" },
  },
};

/** Create the realtime call: post the peer's SDP offer; returns Inworld's answer and the call id (for the sideband). */
export async function exchangeVoiceSdp(key: string, offer: string): Promise<{ answer: string; callId: string }> {
  const res = await inworldRequest(key, "/v1/realtime/calls", {
    method: "POST",
    contentType: "application/json",
    body: JSON.stringify({ sdp: offer, session: initialSession }),
    signal: AbortSignal.timeout(20_000),
  });
  const call: unknown = await res.json();
  if (!isRecord(call) || typeof call.id !== "string" || !call.id) throw new Error("Inworld did not return a call id.");
  if (typeof call.sdp !== "string" || !call.sdp) throw new Error("Inworld did not return a voice answer.");
  return { answer: call.sdp, callId: call.id };
}
