import { toolArgs } from "../toolArgs";
import { questionContentFromVoice } from "../questionContentFromVoice";
import { voicedSession } from "../voicedSession";
import type { VoiceToolContext } from "../VoiceToolContext";

/**
 * Answer (or skip) the question the session waits on with the user's spoken answer. The request id must match, so
 * a newer question the user has not heard is never answered by mistake.
 */
export async function answerQuestionTool(ctx: VoiceToolContext, args: Record<string, unknown>): Promise<unknown> {
  const voiced = voicedSession(ctx);
  if (!voiced.ok) return voiced;
  const { session } = voiced;
  const question = session.question;
  if (!question) return { ok: false, error: "The agent is not waiting for an answer." };
  if (toolArgs.string(args, "request_id") !== question.requestId) {
    return { ok: false, error: "That question is no longer waiting. Call get_status and ask the user about the current one." };
  }
  if (toolArgs.boolean(args, "skip")) {
    return ctx.sessions.questions.answer(session.id, question.requestId, { action: "decline" })
      ? { ok: true, skipped: true }
      : { ok: false, error: "That question is no longer waiting." };
  }
  const content = questionContentFromVoice(question.fields, args);
  if (!ctx.sessions.questions.answer(session.id, question.requestId, { action: "accept", content })) {
    const missing = question.fields.filter((field) => field.required && content[field.key] === undefined);
    const which = missing.map((field) => field.key).join(", ");
    return { ok: false, error: missing.length ? `No valid answer for: ${which}.` : "That question is no longer waiting." };
  }
  return { ok: true, answered: Object.keys(content).length };
}
