import type { CurrentVoiceCall } from "./CurrentVoiceCall";
import { runVoiceTool } from "./runVoiceTool";
import type { VoiceConversation } from "./VoiceConversation";
import type { VoiceToolContext } from "./VoiceToolContext";

/** Run the tool a realtime event calls and send its output back, unless a reconnect replaced the call meanwhile. */
export async function answerToolCall(
  event: Record<string, unknown>,
  calls: CurrentVoiceCall,
  tools: VoiceToolContext,
  trigger: VoiceConversation["trigger"],
): Promise<void> {
  const callId = String(event.call_id ?? "");
  const name = String(event.name ?? "");
  const args = String(event.arguments ?? "");
  if (!callId) return;
  const call = calls.current;
  const output = await runVoiceTool(tools, name, args, trigger);
  // A new call after a reconnect never asked for this output.
  if (!call || call !== calls.current) return;
  call.send({ type: "conversation.item.create", item: { type: "function_call_output", call_id: callId, output } });
}
