import { ROOT_CONTEXT, SpanStatusCode, trace, type Attributes, type Context, type Span } from "@opentelemetry/api";
import type { ToolCallUpdate } from "@agentclientprotocol/sdk/unstable";
import type { TranscriptTurn } from "../../shared/transcript";
import { telemetry } from "./telemetry";

type TracedTurn = { span: Span; context: Context; tools: Map<string, Span> };

type AgentTraceOptions = {
  /** `gen_ai.agent.name`, and part of the turn's span name. */
  agent: string;
  /** Set on every span. */
  attributes: Attributes;
  /** Read as a turn starts. */
  turnAttributes?: () => Attributes;
  /** Read as a turn ends. */
  endAttributes?: () => Attributes;
  /** The span this agent's turns run under; without one each turn is its own trace. */
  parent?: () => Context | undefined;
};

/**
 * One agent's turns as OpenTelemetry spans, named by the GenAI conventions: `invoke_agent` for a turn, with an
 * `execute_tool` under it for each tool call. Only names, times and outcomes are recorded. A tool call's title is
 * left out because it can hold a whole shell command or file path.
 */
export class AgentTrace {
  /** Turns still running; null for one that started while telemetry was off. */
  private turns = new Map<string, TracedTurn | null>();
  /** The turn last updated. A tool call is reported right after it updates its turn. */
  private latestId = "";
  /** The last turn started, which may have ended since. */
  context: Context | undefined;

  constructor(private readonly options: AgentTraceOptions) {}

  /** The turn in progress, if it is being traced. */
  get current(): TracedTurn | null {
    return this.turns.get(this.latestId) ?? null;
  }

  /** Called on every streamed chunk, so a turn already being traced costs one lookup. */
  noteTurn(turn: TranscriptTurn): void {
    if (turn.user?.queued) {
      // A follow-up opens just before it is marked as waiting. A span that never ends is never sent.
      this.turns.delete(turn.id);
      return;
    }
    this.latestId = turn.id;
    if (turn.status !== "running") this.end(turn);
    else if (!this.turns.has(turn.id)) this.turns.set(turn.id, this.start());
  }

  noteTool(tool: ToolCallUpdate): void {
    const turn = this.current;
    const tracer = telemetry.current()?.tracer;
    if (!turn || !tracer) return;
    const name = tool.name || tool.kind || "other";
    let span = turn.tools.get(tool.toolCallId);
    if (!span) {
      span = tracer.startSpan("execute_tool", {
        attributes: {
          ...this.options.attributes,
          "gen_ai.operation.name": "execute_tool",
          "gen_ai.agent.name": this.options.agent,
          "gen_ai.tool.call.id": tool.toolCallId,
        },
      }, turn.context);
      turn.tools.set(tool.toolCallId, span);
    }
    // Finished tool calls can still get updates.
    if (!span.isRecording()) return;
    span.updateName(`execute_tool ${name}`).setAttribute("gen_ai.tool.name", name);
    if (tool.status === "failed") span.setStatus({ code: SpanStatusCode.ERROR }).setAttribute("error.type", "_OTHER");
    if (tool.status === "completed" || tool.status === "failed") span.end();
  }

  private start(): TracedTurn | null {
    const tracer = telemetry.current()?.tracer;
    if (!tracer) return null;
    const { agent, attributes, turnAttributes, parent } = this.options;
    const span = tracer.startSpan(`invoke_agent ${agent}`, {
      attributes: {
        ...attributes,
        "gen_ai.operation.name": "invoke_agent",
        "gen_ai.agent.name": agent,
        ...turnAttributes?.(),
      },
    }, parent?.() ?? ROOT_CONTEXT);
    this.context = trace.setSpan(ROOT_CONTEXT, span);
    return { span, context: this.context, tools: new Map() };
  }

  private end(turn: TranscriptTurn): void {
    const traced = this.turns.get(turn.id);
    if (!traced) {
      this.turns.delete(turn.id);
      return;
    }
    for (const tool of traced.tools.values()) if (tool.isRecording()) tool.end();
    traced.span.setAttributes({ ...this.options.endAttributes?.() });
    if (turn.status === "stopped") traced.span.setAttribute("birdsong.turn.stopped", true);
    // A failed turn completes first and reports its error in the same tick.
    queueMicrotask(() => {
      this.turns.delete(turn.id);
      if (traced.span.isRecording()) traced.span.end();
    });
  }
}
