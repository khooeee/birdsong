import type { ContentBlock } from "@agentclientprotocol/sdk/unstable";
import { agentPrompt } from "./agentPrompt";
import type { PromptHost } from "./PromptHost";

/** Attach app context and settle its delivery when the agent accepts or refuses the request. */
export async function withHostPrompt<Result>(
  host: Pick<PromptHost, "hasBirdsongTools" | "slashCommands" | "callbacks">,
  text: string,
  send: (prompt: ContentBlock[]) => Promise<Result>,
  accepted: (result: Result) => boolean,
): Promise<Result> {
  let settle: ((delivered: boolean) => void) | undefined;
  let delivered = false;
  try {
    const prompt = agentPrompt(text, host.hasBirdsongTools(), host.slashCommands(), () => {
      const context = host.callbacks().takePromptContext?.();
      settle = context?.settle;
      return context?.text ?? null;
    });
    const result = await send(prompt);
    delivered = accepted(result);
    return result;
  } finally {
    settle?.(delivered);
  }
}
