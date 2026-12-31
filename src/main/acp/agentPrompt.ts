import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { SlashCommand } from "../../shared/session";
import { BIRDSONG_INSTRUCTIONS } from "../mcp/birdsongInstructions";
import { isNativeSlashCommand } from "./isNativeSlashCommand";
import type { PromptContext } from "./PromptContext";

/**
 * Attach app context at delivery time; the saved user message remains exactly as typed. `takeContext` hands over
 * one-time context (a todo, a Continue with brief, the user's `!` commands), and is only called when context is attached.
 */
export function agentPrompt(
  text: string,
  hasBirdsongTools: boolean,
  commands: readonly SlashCommand[],
  takeContext: () => PromptContext | null,
): acp.ContentBlock[] {
  // Adapters parse native slash commands from a single text block.
  if (isNativeSlashCommand(text, commands)) return [{ type: "text", text }];
  const taken = takeContext();
  const once = taken?.text;
  const user: acp.ContentBlock = { type: "text", text: taken?.todo ? `${taken.todo}\n\n${text}` : text };
  const tools = hasBirdsongTools ? [BIRDSONG_INSTRUCTIONS] : [];
  const context = once ? [...tools, once] : tools;
  if (!context.length) return [user];
  // Some adapters inspect the first block for titles and other native prompt behavior.
  return [user, { type: "text", text: ["<birdsong_context>", ...context, "</birdsong_context>"].join("\n") }];
}
