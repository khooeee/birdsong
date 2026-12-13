import * as acp from "@agentclientprotocol/sdk/unstable";
import { formatAgentError } from "../../shared/formatAgentError";
import type { PromptHost } from "./PromptHost";
import type { PromptQueue } from "./PromptQueue";
import type { MidTurnPrompts } from "./MidTurnPrompts";
import { PromptDelivery } from "./PromptDelivery";
import { withHostPrompt } from "./withHostPrompt";
import { isPiAdapterCommand } from "./piAdapterCommandWorkaround";
import { isNativeSlashCommand } from "./isNativeSlashCommand";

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
    agent: host.agent,
    isRunning,
    prompt: (text, id) => prompts.send(text, id),
    steer: async (method, text) => {
      if (host.agent === "pi" && isPiAdapterCommand(text)) return "promptRequired";
      // Grok parses slash commands on session/prompt. Interjections go directly to the model.
      if (method === "_x.ai/interject" && isNativeSlashCommand(text, host.slashCommands())) return "promptRequired";
      const { connection, sessionId } = live();
      return withHostPrompt(host, text, async (prompt) => {
        if (method === "_x.ai/interject") {
          if (!prompt.every((block) => block.type === "text")) return "promptRequired";
          const response = await connection.agent.request(method, {
            sessionId,
            text: prompt.map((block) => block.text).join("\n\n"),
          });
          // Grok's queue holds interjections for the running turn, consumed at its next safe point.
          // Grok nests the reply one level down: { result: { status: "queued" } }.
          const body =
            response && typeof response === "object" && "result" in response &&
            response.result && typeof response.result === "object"
              ? response.result
              : response;
          if (body && typeof body === "object" && "status" in body && body.status === "queued") {
            return "injected";
          }
        } else {
          const response = await connection.agent.request(method, {
            sessionId,
            prompt,
            _meta: { steering: { idleBehavior: "promptRequired" } },
          });
          if (response && typeof response === "object" && "outcome" in response) {
            const { outcome } = response;
            if (outcome === "injected" || outcome === "startedNewTurn" || outcome === "promptRequired") return outcome;
          }
        }
        // Retrying an ambiguous failure could deliver the same instruction twice.
        throw new Error("The agent did not confirm delivery of the steering message.");
      }, (outcome) => outcome !== "promptRequired");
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
