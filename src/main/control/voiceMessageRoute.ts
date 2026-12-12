import type { IncomingMessage, ServerResponse } from "node:http";
import { errorMessage } from "../../shared/errorMessage";
import type { SessionManager } from "../sessions/SessionManager";
import { transcribeVoiceMessage } from "../voice/transcribeVoiceMessage";
import { readBody } from "./readBody";
import { sendJson } from "./sendJson";

const maxAudioBytes = 2 * 1024 * 1024;
const inFlight = new Map<string, Promise<string>>();

/** Transcribe a Watch recording and deliver it to the agent as an ordinary user prompt. */
export async function handleVoiceMessage(
  req: IncomingMessage, res: ServerResponse, query: URLSearchParams, sessions: SessionManager,
): Promise<void> {
  const sessionId = query.get("sessionId");
  const messageId = query.get("messageId")?.toLowerCase();
  if (!sessionId || !messageId || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/.test(messageId)) {
    req.resume();
    return sendJson(res, 400, { error: "A session ID and message UUID are required." });
  }
  if (!sessions.getSession(sessionId)) {
    req.resume();
    return sendJson(res, 404, { error: "Session not found" });
  }
  if (req.headers["content-type"] !== "audio/mp4") {
    req.resume();
    return sendJson(res, 415, { error: "Send an M4A recording." });
  }

  try {
    const audio = await readBody(req, maxAudioBytes);
    if (!audio) return sendJson(res, 413, { error: "The recording is larger than 2 MiB." });
    if (!audio.byteLength) return sendJson(res, 400, { error: "The recording was empty." });

    const key = JSON.stringify([sessionId, messageId]);
    let delivery = inFlight.get(key);
    if (!delivery) {
      delivery = sendVoicePrompt(sessions, sessionId, messageId, audio).finally(() => inFlight.delete(key));
      inFlight.set(key, delivery);
    }
    const turnId = await delivery;
    return sendJson(res, 200, { sessionId, turnId, ok: true });
  } catch (error) {
    return sendJson(res, 400, { error: errorMessage(error) });
  }
}

async function sendVoicePrompt(
  sessions: SessionManager, sessionId: string, messageId: string, audio: Buffer,
): Promise<string> {
  // The message ID is kept in the transcript, including when the prompt steers an active turn.
  const turns = await sessions.getTranscript(sessionId);
  const delivered = turns.find((turn) => turn.user?.id === messageId ||
    turn.events.some((item) => item.role === "user" && item.id === messageId));
  if (delivered) return delivered.id;
  return sessions.enqueuePrompt(sessionId, await transcribeVoiceMessage(audio), { messageId, fromUser: true });
}
