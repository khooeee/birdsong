import type { AgentKind } from "../../shared/agentKind";

/** How long to leave an agent alone when it doesn't say when it can work again. */
const UNKNOWN_MS = 60 * 60_000;

/** Agents that hit a usage limit or failed to start, so Auto continue doesn't bounce back to them. */
export class UnavailableAgents {
  private readonly until = new Map<AgentKind, number>();

  add(agent: AgentKind, until: number | null): void {
    this.until.set(agent, until ?? Date.now() + UNKNOWN_MS);
  }

  has(agent: AgentKind): boolean {
    return (this.until.get(agent) ?? 0) > Date.now();
  }

  /** The agent finished a turn, so it works again, for example after buying credits. */
  delete(agent: AgentKind): void {
    this.until.delete(agent);
  }
}
