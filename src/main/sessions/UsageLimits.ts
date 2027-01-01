import type { AgentKind } from "../../shared/agentKind";
import { errorMessage } from "../../shared/errorMessage";
import { getAppSettings } from "../appSettings";
import { autoContinue } from "./autoContinue";
import type { ManagedSession } from "./ManagedSession";
import { promptSession } from "./promptSession";
import type { SessionDeps } from "./SessionDeps";
import type { SessionState } from "./SessionState";
import { UnavailableAgents } from "./UnavailableAgents";
import { UsageLimitResumer } from "./UsageLimitResumer";

/** A limit that resets this soon isn't worth a switch, which costs the new agent a brief of the work so far. */
const SHORT_WAIT_MS = 10 * 60_000;

/** What happens to a session when a usage limit stops its turn: wait for the reset, or Auto continue. */
export class UsageLimits {
  private readonly resumer: UsageLimitResumer;
  private readonly unavailable = new UnavailableAgents();

  constructor(private readonly state: SessionState, private readonly deps: () => SessionDeps) {
    this.resumer = new UsageLimitResumer(state, (sessionId, text) => promptSession(deps(), sessionId, text));
  }

  start(): void {
    this.resumer.start();
  }

  stop(): void {
    this.resumer.stop();
  }

  /** Call off a pending resume or Auto continue; returns whether there was one. */
  cancel(sessionId: string): boolean {
    return this.resumer.cancel(sessionId);
  }

  /** The session's agent hit its limit, which resets at `resetAt` (epoch ms, null when unknown). */
  reached(session: ManagedSession, resetAt: number | null, retryPrompt?: string): void {
    this.unavailable.add(session.agent, resetAt);
    if (resetAt !== null) this.resumer.schedule(session, resetAt, retryPrompt);
    if (session.sandbox || !getAppSettings().autoContinue) return;
    // Switching Home's agent would make Birdsong replace its chat, which follows the agent in Settings.
    if (session.id === this.state.homeId) return;
    if (resetAt !== null && resetAt - Date.now() <= SHORT_WAIT_MS) return;
    void autoContinue(this.deps(), session, this.unavailable, retryPrompt, (prompt) => {
      if (resetAt !== null) this.resumer.schedule(session, resetAt, prompt);
    }).catch((error) => console.warn(`[usage limit] continuing ${session.id} failed:`, errorMessage(error)));
  }

  /** The agent finished a turn, so any limit it had is over. */
  worked(agent: AgentKind): void {
    this.unavailable.delete(agent);
  }
}
