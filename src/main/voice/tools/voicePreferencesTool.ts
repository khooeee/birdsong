import { voiceEditRequested } from "../memory/voiceEditRequested";
import { toolArgs } from "../toolArgs";
import { voicedSession } from "../voicedSession";
import type { VoiceToolContext } from "../VoiceToolContext";

/** A quoted request has to come from the current speaker, even if a previous call contained the same tool request. */
export async function voicePreferencesTool(ctx: VoiceToolContext, args: Record<string, unknown>): Promise<unknown> {
  const voiced = voicedSession(ctx);
  if (!voiced.ok) return voiced;
  const speech = ctx.lastSpeech();
  const saved = await ctx.preferences.read();
  if (ctx.sessionId() !== voiced.session.id || ctx.lastSpeech() !== speech) {
    return { ok: false, error: "The conversation moved on." };
  }
  const action = toolArgs.string(args, "action");
  if (action === "list") return { memories: saved.memories, vocabulary: saved.vocabulary };
  const request = toolArgs.string(args, "request") ?? "";
  if (!action || !voiceEditRequested(speech, request, action, ctx.sessions.getSettings().voiceLanguage)) {
    return { ok: false, error: "Only change personal memory on an explicit request in the user's latest speech." };
  }
  const kind = toolArgs.string(args, "kind");
  const text = toolArgs.string(args, "text");
  if ((kind !== "memory" && kind !== "term") || !text) return { ok: false, error: "Specify the kind and text." };
  const entries = kind === "memory" ? saved.memories : saved.vocabulary;
  const index = entries.findIndex((line) => line.toLowerCase() === text.toLowerCase());
  if (action === "remember") {
    if (index !== -1) return { ok: true, alreadySaved: true };
    entries.push(text);
  } else if (action === "forget" || action === "replace") {
    // Never do a fuzzy delete. Let the caller disambiguate first.
    if (index === -1) return { ok: false, error: "No exact match. List the saved entries before editing." };
    if (action === "forget") entries.splice(index, 1);
    else {
      const replacement = toolArgs.string(args, "replacement");
      if (!replacement) return { ok: false, error: "Specify the replacement." };
      entries[index] = replacement;
    }
  } else return { ok: false, error: "Unknown memory action." };
  await ctx.preferences.save(saved);
  return { ok: true, action, kind };
}
