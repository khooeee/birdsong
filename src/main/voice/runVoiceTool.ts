import { errorMessage } from "../../shared/errorMessage";
import { answerPermissionTool } from "./tools/answerPermissionTool";
import { answerQuestionTool } from "./tools/answerQuestionTool";
import { getStatusTool } from "./tools/getStatusTool";
import { readTurnsTool } from "./tools/readTurnsTool";
import { recallVoiceTool } from "./tools/recallVoiceTool";
import { sendPromptTool } from "./tools/sendPromptTool";
import { stopListeningTool } from "./tools/stopListeningTool";
import { stopSessionTool } from "./tools/stopSessionTool";
import { stopVoiceTool } from "./tools/stopVoiceTool";
import { voicePreferencesTool } from "./tools/voicePreferencesTool";
import { webSearchTool } from "./tools/webSearchTool";
import { toolArgs } from "./toolArgs";
import type { VoiceConversation } from "./VoiceConversation";
import type { VoiceToolContext } from "./VoiceToolContext";

type Handler = (ctx: VoiceToolContext, args: Record<string, unknown>) => Promise<unknown>;

const HANDLERS: Record<string, Handler> = {
  get_status: getStatusTool,
  read_turns: readTurnsTool,
  recall_voice: recallVoiceTool,
  voice_preferences: voicePreferencesTool,
  send_prompt: sendPromptTool,
  stop_session: stopSessionTool,
  answer_question: answerQuestionTool,
  answer_permission: answerPermissionTool,
  web_search: webSearchTool,
  stop_listening: stopListeningTool,
  stop_voice: stopVoiceTool,
};

/** Only a live request can access private history or act on a session. */
const USER_ONLY = new Set([
  "send_prompt", "stop_session", "answer_question", "answer_permission", "stop_listening", "stop_voice",
  "web_search", "recall_voice", "voice_preferences",
]);

/** Run one tool call and return the `function_call_output` string, in full. */
export async function runVoiceTool(
  ctx: VoiceToolContext,
  name: string,
  rawArgs: string,
  trigger: VoiceConversation["trigger"],
): Promise<string> {
  const handler = HANDLERS[name];
  let result: unknown;
  if (!handler) {
    result = { ok: false, error: `Unknown tool ${name}.` };
  } else if (trigger !== "user" && USER_ONLY.has(name)) {
    result = {
      ok: false,
      error: trigger === "feedback"
        ? "The user asked for feedback on a brainstorm. Discuss their ideas without taking action."
        : "Refused: a Birdsong notice triggered this response, not the user. Ask the user, and act only on their spoken answer.",
    };
  } else {
    try {
      result = await handler(ctx, toolArgs.parse(rawArgs));
    } catch (error) {
      result = { ok: false, error: errorMessage(error) };
    }
  }
  return JSON.stringify(result);
}
