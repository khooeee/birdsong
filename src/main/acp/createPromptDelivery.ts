import * as acp from "@agentclientprotocol/sdk/unstable";
import { formatAgentError } from "../../shared/formatAgentError";
import type { PromptHost } from "./PromptHost";
import type { PromptQueue } from "./PromptQueue";
import type { MidTurnPrompts } from "./MidTurnPrompts";
import { PromptDelivery } from "./PromptDelivery";
import { withHostPrompt } from "./withHostPrompt";
import { isPiAdapterCommand } from "./piAdapterCommandWorkaround";

/** A session's delivery: steer the running turn where the agent can, else queue a prompt. */
export function createPromptDelivery(
  host: PromptHost,
  prompts: PromptQueue,
  midTurn: MidTurnPrompts,
  isRunning: () => boolean,
): PromptDelivery {
  const live = () => {
    const connection = host.connection();
    const sessionId = host.sessionId();
    if (!connection || !sessionId || host.isDisposed()) throw new Error("Session closed");
    return { connection, sessionId };
  };

  return new PromptDelivery({
    isRunning,
    prompt: (text, id) => prompts.send(text, id),
    steer: async (text) => {
      if (host.agent === "pi" && isPiAdapterCommand(text)) return { outcome: "promptRequired" };
      const { connection, sessionId } = live();
      return withHostPrompt(host, text, (prompt) => connection.agent.request("_session/steering", {
        sessionId,
        prompt,
        _meta: { steering: { idleBehavior: "promptRequired" } },
      }), (response) => {
        if (!response || typeof response !== "object" || !("outcome" in response)) return false;
        return response.outcome === "injected" || response.outcome === "startedNewTurn";
      });
    },
    injectPrompt: (text) => {
      const turnId = host.turns.activeTurnId() ?? undefined;
      midTurn.send(
        () => {
          const { connection, sessionId } = live();
          return withHostPrompt(host, text,
            (prompt) => connection.agent.request(acp.methods.agent.session.prompt, { sessionId, prompt }),
            (response) => response.stopReason !== "cancelled");
        },
        (error) => {
          if (!host.isDisposed()) host.noteSystem(formatAgentError(error), turnId);
        },
      );
    },
    onSupport: (supported) => host.callbacks().onSteeringSupport(supported),
  });
}
