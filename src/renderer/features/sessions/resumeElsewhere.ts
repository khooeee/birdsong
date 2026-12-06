import type { AgentKind } from "../../../shared/agentKind";
import type { Session } from "../../../shared/session";
import { railModeStore } from "../explorer/railModeStore";

/** Continue the session with another agent; from Files mode this goes back to Sessions so its chat is shown. */
export function resumeElsewhere(source: Session, agent: AgentKind): void {
  railModeStore.set("sessions");
  void window.birdsong.continueSession(source.id, agent).catch(console.error);
}
