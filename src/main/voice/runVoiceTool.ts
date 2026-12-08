import { errorMessage } from "../../shared/errorMessage";
import { answerPermissionTool } from "./tools/answerPermissionTool";
import { answerQuestionTool } from "./tools/answerQuestionTool";
import { getStatusTool } from "./tools/getStatusTool";
import { readTurnsTool } from "./tools/readTurnsTool";
import { sendPromptTool } from "./tools/sendPromptTool";
import { stopSessionTool } from "./tools/stopSessionTool";
import { stopVoiceTool } from "./tools/stopVoiceTool";
import { webSearchTool } from "./tools/webSearchTool";
import { toolArgs } from "./toolArgs";
import type { VoiceToolContext } from "./VoiceToolContext";

type Handler = (ctx: VoiceToolContext, args: Record<string, unknown>) => Promise<unknown>;

const HANDLERS: Record<string, Handler> = {
  get_status: getStatusTool,
  read_turns: readTurnsTool,
  send_prompt: sendPromptTool,
  stop_session: stopSessionTool,
  answer_question: answerQuestionTool,
  answer_permission: answerPermissionTool,
  web_search: webSearchTool,
  stop_voice: stopVoiceTool,
};

/** Tools that change the session; refused unless the user's own speech triggered the response. */
const USER_ONLY = new Set(["send_prompt", "stop_session", "answer_question", "answer_permission"]);

/** Run one tool call and return the `function_call_output` string, in full. */
export async function runVoiceTool(
  ctx: VoiceToolContext,
  name: string,
  rawArgs: string,
  trigger: "user" | "notice",
): Promise<string> {
  const handler = HANDLERS[name];
  let result: unknown;
  if (!handler) {
    result = { ok: false, error: `Unknown tool ${name}.` };
  } else if (trigger === "notice" && USER_ONLY.has(name)) {
    result = {
      ok: false,
      error: "Refused: a Birdsong notice triggered this response, not the user. Ask the user, and act only on their spoken answer.",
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
