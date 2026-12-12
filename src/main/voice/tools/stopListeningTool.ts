import type { VoiceToolContext } from "../VoiceToolContext";

/** The user can resume only from the mic button on the device carrying the call. */
export async function stopListeningTool(ctx: VoiceToolContext): Promise<unknown> {
  ctx.stopListening();
  return { ok: true };
}
