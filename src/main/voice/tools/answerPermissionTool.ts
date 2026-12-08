import { toolArgs } from "../toolArgs";
import { voicedSession } from "../voicedSession";
import type { VoiceToolContext } from "../VoiceToolContext";

/**
 * Answer the tool call the session waits on with the user's spoken choice. The request id must match, so a newer
 * request the user has not heard is never answered by mistake.
 */
export async function answerPermissionTool(ctx: VoiceToolContext, args: Record<string, unknown>): Promise<unknown> {
  const voiced = voicedSession(ctx);
  if (!voiced.ok) return voiced;
  const { session } = voiced;
  const request = session.permissionRequest;
  if (!request) return { ok: false, error: "The agent is not waiting for approval." };
  if (toolArgs.string(args, "request_id") !== request.requestId) {
    return { ok: false, error: "That request is no longer waiting. Call get_status and ask the user about the current one." };
  }
  const pick = toolArgs.string(args, "option_id")?.toLowerCase();
  const option = request.options.find((item) => item.optionId.toLowerCase() === pick || item.name.toLowerCase() === pick);
  if (!option) return { ok: false, error: "No such option. Use an option_id from the request." };
  if (!ctx.sessions.permissions.answer(session.id, request.requestId, option.optionId)) {
    return { ok: false, error: "That request is no longer waiting." };
  }
  return { ok: true, chose: option.name };
}
