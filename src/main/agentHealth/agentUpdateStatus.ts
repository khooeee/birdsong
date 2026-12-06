import type { AgentKind } from "../../shared/agentKind";
import type { AgentUpdateResult } from "../../shared/agentUpdateResult";
import type { AgentUpdates } from "../../shared/agentUpdates";
import { listenerSet } from "../../shared/listenerSet";

/** Queued or running updates per agent; the same agent can be asked for twice. */
const running = new Map<AgentKind, number>();
const results = new Map<AgentKind, AgentUpdates["results"][number]>();
const changes = listenerSet();
/** Starts from the clock, so a relaunched Birdsong is always newer than anything a phone has already seen. */
let revision = Date.now();

function bump(): number {
  revision = Math.max(revision + 1, Date.now());
  return revision;
}

/** Which agent CLI updates are running and how each agent's last one went, for the phones to follow live. */
export const agentUpdateStatus = {
  subscribe: changes.subscribe,

  snapshot(): AgentUpdates {
    return { revision, running: [...running.keys()], results: [...results.values()] };
  },

  started(kind: AgentKind): void {
    running.set(kind, (running.get(kind) ?? 0) + 1);
    bump();
    changes.notify();
  },

  /** `result` is absent when the update failed before it could say how it went. */
  finished(kind: AgentKind, result?: AgentUpdateResult): void {
    const left = (running.get(kind) ?? 1) - 1;
    if (left > 0) running.set(kind, left);
    else running.delete(kind);
    const at = bump();
    if (result) results.set(kind, { ...result, revision: at });
    changes.notify();
  },
};
