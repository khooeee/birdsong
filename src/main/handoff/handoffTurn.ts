import { randomUUID } from "node:crypto";
import type { AgentKind } from "../../shared/agentKind";
import { AGENT_LABELS } from "../../shared/agentLabels";
import type { TranscriptItem, TranscriptTurn } from "../../shared/transcript";

/** The "Continued with …" turn: it names the agent leaving and holds the brief the new agent gets. */
export function handoffTurn(to: AgentKind, from: NonNullable<TranscriptItem["handoffFrom"]>, brief: string): TranscriptTurn {
  const at = Date.now();
  return {
    id: randomUUID(),
    at,
    user: { id: randomUUID(), role: "handoff", text: `Continued with ${AGENT_LABELS[to]}`, at, handoffFrom: from },
    assistant: { id: randomUUID(), role: "handoff", text: brief, at },
    events: [],
    fileChanges: [],
    status: "complete",
  };
}
