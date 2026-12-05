import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { SlashCommand } from "../../shared/session";
import { BIRDSONG_INSTRUCTIONS } from "../mcp/birdsongInstructions";
import { mentionedSessionsContext } from "../mentions/mentionedSessionsContext";
import type { PromptMentions } from "../mentions/PromptMentions";

const NO_MENTIONS: PromptMentions = { links: [], sessions: [] };

/**
 * Attach app context at delivery time; the saved user message remains exactly as typed. `takeShellContext`
 * hands over the user's `!` commands since the last prompt, and is only called when context is attached.
 * `resolveMentions` turns the text's `@` mentions into resource links and session pointers.
 */
export function agentPrompt(
  text: string,
  hasBirdsongTools: boolean,
  commands: readonly SlashCommand[],
  takeShellContext: () => string | null,
  resolveMentions: (text: string) => PromptMentions = () => NO_MENTIONS,
): acp.ContentBlock[] {
  const user: acp.ContentBlock = { type: "text", text };
  // Adapters parse native slash commands from a single text block.
  const command = /^\s*\/(\S+)/.exec(text)?.[1];
  const native = command !== undefined && commands.some((item) => item.name.replace(/^\//, "") === command);
  if (native) return [user];
  const mentions = resolveMentions(text);
  const sessions = mentionedSessionsContext(mentions.sessions, hasBirdsongTools);
  const shell = takeShellContext();
  const context = [
    ...(hasBirdsongTools ? [BIRDSONG_INSTRUCTIONS] : []),
    ...(sessions ? [sessions] : []),
    ...(shell ? [shell] : []),
  ];
  // Some adapters inspect the first block for titles and other native prompt behavior.
  const blocks: acp.ContentBlock[] = [user, ...mentions.links];
  if (context.length) blocks.push({ type: "text", text: ["<birdsong_context>", ...context, "</birdsong_context>"].join("\n") });
  return blocks;
}
