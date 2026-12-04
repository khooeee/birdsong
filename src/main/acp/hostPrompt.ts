import type * as acp from "@agentclientprotocol/sdk/unstable";
import { agentPrompt } from "./agentPrompt";
import type { PromptHost } from "./PromptHost";

/** The blocks a prompt or steer delivers to `host`'s agent, with the user's `!` command reports since the last one. */
export function hostPrompt(
  host: Pick<PromptHost, "hasBirdsongTools" | "slashCommands" | "callbacks">,
  text: string,
): acp.ContentBlock[] {
  return agentPrompt(text, host.hasBirdsongTools(), host.slashCommands(), () => host.callbacks().takeShellContext?.() ?? null);
}
