import { agentTurns } from "../../../shared/agentTurns";
import { permissionPayload } from "../permissionPayload";
import { questionPayload } from "../questionPayload";
import { spokenStatus } from "../spokenStatus";
import { turnSnapshot } from "../turnSnapshot";
import { voicedSession } from "../voicedSession";
import type { VoiceToolContext } from "../VoiceToolContext";

/**
 * The session's status, current step, last result, any open question or approval request, running searches and
 * unspoken notices.
 */
export async function getStatusTool(ctx: VoiceToolContext): Promise<unknown> {
  const voiced = voicedSession(ctx);
  if (!voiced.ok) return voiced;
  const { session } = voiced;
  const turns = agentTurns(await ctx.sessions.getTranscript(session.id));
  if (ctx.sessionId() !== session.id) return { ok: false, error: "The session changed." };
  const latest = turns.at(-1);
  const finished = turns.findLast((turn) => turn.status !== "running");
  const searching = ctx.searching();
  const unannounced = ctx.takeNotices(finished?.id);
  return {
    status: spokenStatus(session.status),
    ...(session.error ? { error: session.error } : {}),
    ...(latest?.status === "running" ? { current: turnSnapshot(latest) } : {}),
    ...(finished ? { lastResult: turnSnapshot(finished) } : {}),
    ...(session.question ? { question: questionPayload(session.question) } : {}),
    ...(session.permissionRequest ? { permission: permissionPayload(session.permissionRequest) } : {}),
    ...(searching.length ? { searching } : {}),
    ...(unannounced.length ? { unannounced } : {}),
    ...(turns.length ? {} : { note: "No prompts yet." }),
  };
}
