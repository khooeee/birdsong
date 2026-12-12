import { voiceHistory } from "../memory/voiceHistory";
import { toolArgs } from "../toolArgs";
import { voicedSession } from "../voicedSession";
import type { VoiceToolContext } from "../VoiceToolContext";

/** Search only the conversation the current mic belongs to. Never take a session id from the model. */
export async function recallVoiceTool(ctx: VoiceToolContext, args: Record<string, unknown>): Promise<unknown> {
  const voiced = voicedSession(ctx);
  if (!voiced.ok) return voiced;
  const id = voiced.session.id;
  const question = ctx.lastSpeech();
  const turns = await ctx.sessions.getTranscript(id);
  if (ctx.sessionId() !== id) return { ok: false, error: "The session changed." };
  const query = toolArgs.string(args, "query") ?? "";
  // The lookup question itself usually contains the search terms.
  const last = turns.findLast((turn) => turn.user?.role === "voice");
  const end = last?.user?.text === question && !last.assistant ? last.at : Infinity;
  const before = Math.min(toolArgs.number(args, "before") ?? Infinity, end);
  return { excerpts: voiceHistory(turns, { query, before }) };
}
