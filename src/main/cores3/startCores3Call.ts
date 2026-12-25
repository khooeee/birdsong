import { errorMessage } from "../../shared/errorMessage";
import type { VoiceAgent } from "../voice/VoiceAgent";
import type { Cores3Channel } from "./Cores3Channel";
import type { Cores3Sessions } from "./Cores3Sessions";

/** The chime is loud on a speaker that sits on the desk. */
const ACK_GAIN = 0.7;

/** Talk on the CoreS3: a voice call with the session it shows. Home starts in the background if needed. */
export async function startCores3Call(sessions: Cores3Sessions, voice: VoiceAgent, channel: Cores3Channel): Promise<void> {
  try {
    const sessionId = await sessions.open();
    if (channel.active) voice.phoneSocket(channel, { sessionId, ackGain: ACK_GAIN, askPending: true });
  } catch (error) {
    channel.send({ type: "error", message: errorMessage(error) });
    channel.close();
  }
}
