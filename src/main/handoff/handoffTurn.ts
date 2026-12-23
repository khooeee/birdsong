import { randomUUID } from "node:crypto";
import type { AgentKind } from "../../shared/agentKind";
import { AGENT_LABELS } from "../../shared/agentLabels";
import type { TranscriptItem, TranscriptTurn } from "../../shared/transcript";

/**
 * The "Continued with …" turn: it names the agent leaving and holds the brief the new agent gets. `reason` says why
 * Birdsong switched by itself.
 */
export function handoffTurn(
  to: AgentKind,
  from: NonNullable<TranscriptItem["handoffFrom"]>,
  brief: string,
  reason?: string,
): TranscriptTurn {
  const at = Date.now();
  const text = `Continued with ${AGENT_LABELS[to]}${reason ? `: ${reason}` : ""}`;
  return {
    id: randomUUID(),
    at,
    user: { id: randomUUID(), role: "handoff", text, at, handoffFrom: from },
    assistant: { id: randomUUID(), role: "handoff", text: brief, at },
    events: [],
    fileChanges: [],
    status: "complete",
  };
}
