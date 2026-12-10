import { SeverityNumber, SpanStatusCode } from "@opentelemetry/api";
import type { Session } from "../../shared/session";
import type { SessionCallbacks } from "../acp/SessionCallbacks";
import { AgentTrace } from "./AgentTrace";
import { sessionModel } from "./sessionModel";
import { telemetry } from "./telemetry";

/** `callbacks`, also tracing the session's turns and logging its errors while Settings has an OTLP address. */
export function withTelemetry(session: Session, callbacks: SessionCallbacks): SessionCallbacks {
  const attributes = { "gen_ai.conversation.id": session.id };
  const agent = new AgentTrace({
    agent: session.agent,
    attributes,
    turnAttributes: () => ({
      "gen_ai.agent.invocation.root": true,
      "gen_ai.request.model": sessionModel(session),
    }),
    // Differs from the requested model when the agent reports switching models mid-turn.
    endAttributes: () => ({ "gen_ai.response.model": sessionModel(session) }),
  });

  const subagents = new Map<string, AgentTrace>();
  const subagent = (id: string): AgentTrace => {
    let found = subagents.get(id);
    if (!found) {
      found = new AgentTrace({ agent: "subagent", attributes, parent: () => agent.context });
      subagents.set(id, found);
    }
    return found;
  };

  const logError = (message: string): void => {
    const turn = agent.current;
    turn?.span.setStatus({ code: SpanStatusCode.ERROR, message }).setAttribute("error.type", "_OTHER");
    telemetry.current()?.logger.emit({
      severityNumber: SeverityNumber.ERROR,
      severityText: "ERROR",
      body: message,
      attributes: { ...attributes, "gen_ai.agent.name": session.agent },
      context: turn?.context,
    });
  };

  return {
    ...callbacks,
    onTurn: (turn) => {
      callbacks.onTurn(turn);
      agent.noteTurn(turn);
    },
    onToolCall: (tool) => {
      callbacks.onToolCall?.(tool);
      agent.noteTool(tool);
    },
    onSubagentTurn: (id, turn) => {
      callbacks.onSubagentTurn?.(id, turn);
      subagent(id).noteTurn(turn);
    },
    onSubagentToolCall: (id, tool) => {
      callbacks.onSubagentToolCall?.(id, tool);
      subagent(id).noteTool(tool);
    },
    onStatus: (status, error) => {
      callbacks.onStatus(status, error);
      if (status === "error") logError(error ?? "Unknown error");
    },
  };
}
