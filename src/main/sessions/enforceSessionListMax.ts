import type { Session } from "../../shared/session";
import { isSessionSnoozed } from "../../shared/isSessionSnoozed";
import { getAppSettings } from "../appSettings";
import { overflowSessionIds } from "./overflowSessionIds";
import { softCloseSession } from "./softCloseSession";
import type { SessionDeps } from "./SessionDeps";

/**
 * Soft-close oldest rail sessions when over sessionListMax. Spares the sessions
 * windows show, `keepId`, snoozed sessions, active workflow sessions and their current workers, and busy sessions.
 */
export async function enforceSessionListMax(deps: SessionDeps, keepId?: string): Promise<boolean> {
  const { state } = deps;
  const isBusy = (session: Session) =>
    session.status === "running" || session.status === "connecting";
  const protect = new Set<string>();
  for (const { activeTabId } of state.views()) if (activeTabId) protect.add(activeTabId);
  if (keepId) protect.add(keepId);
  for (const session of state.sessions.values()) {
    if (session.sandbox || isBusy(session) || isSessionSnoozed(session) || session.workflowRun) protect.add(session.id);
    if (session.workflowRun) protect.add(session.workflowRun.sessionId);
  }
  const max = getAppSettings().sessionListMax;
  const unpinnedCap = Math.max(0, max - state.railLists.pinnedIds.length);
  const toClose = overflowSessionIds(state.railLists.unpinnedIds, unpinnedCap, protect);
  if (toClose.length === 0) return false;
  for (const id of toClose) await softCloseSession(deps, id);
  state.emitSessions();
  return true;
}
