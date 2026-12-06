import { inworldRequest } from "./inworldRequest";
import { voiceKeyStore } from "./voiceKeyStore";

/** A single finished voice message, using the same Mac-side key as Birdsong Voice. */
export async function transcribeVoiceMessage(audio: Buffer): Promise<string> {
  const key = await voiceKeyStore.read();
  if (!key) throw new Error("Add your Inworld API key in Settings → Voice on the Mac.");

  const response = await inworldRequest(key, "/stt/v1/transcribe", {
    method: "POST",
    contentType: "application/json",
    body: JSON.stringify({
      transcribeConfig: { modelId: "inworld/inworld-stt-1", audioEncoding: "AUTO_DETECT" },
      audioData: { content: audio.toString("base64") },
    }),
    signal: AbortSignal.timeout(20_000),
  });
  const result = await response.json() as { transcription?: { transcript?: string } };
  const text = result.transcription?.transcript?.trim();
  if (!text) throw new Error("No speech was recognized. Try recording again.");
  return text;
}
