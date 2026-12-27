import type { SessionState } from "./SessionState";
import type { SessionView } from "./SessionView";

/** The windows showing sessions: this computer's own, and those on other computers connected to it. */
export class SessionViews {
  constructor(private readonly state: SessionState) {}

  get main(): SessionView {
    return this.state.mainView;
  }

  /** A window on another computer: it shows `sessionId` if that is still open, else what this computer's window shows. */
  add(sessionId?: string): SessionView {
    const { state } = this;
    const view: SessionView = { activeTabId: null };
    state.remoteViews.add(view);
    state.setActiveTabId(sessionId && state.sessions.has(sessionId) ? sessionId : state.activeTabId, view);
    state.emitSessions();
    return view;
  }

  remove(view: SessionView): void {
    this.state.remoteViews.delete(view);
  }
}
