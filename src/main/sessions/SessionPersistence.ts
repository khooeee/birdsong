import type { PersistedState } from "../../shared/persistedState";
import { saveState } from "../storage/persist";
import { getAppSettings } from "../appSettings";
import { saveSessionMeta } from "../storage/sessionMeta";
import { saveTranscript } from "../storage/sessionTranscripts";
import { interruptedSessionIds } from "./interruptedSessionIds";
import type { ManagedSession } from "./ManagedSession";
import type { SessionState } from "./SessionState";

/**
 * Writes app state, session meta and transcripts to disk. The rail lists go first, so they are never older than a
 * meta file.
 */
export class SessionPersistence {
  private timer: ReturnType<typeof setTimeout> | null = null;
  /** One save at a time, so an older in-flight save cannot overwrite a newer one. */
  private writing: Promise<void> = Promise.resolve();

  constructor(private readonly state: SessionState) {}

  persist(): Promise<void> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    const run = this.writing.then(() => this.write());
    this.writing = run.then(() => undefined, () => undefined);
    return run;
  }

  /** Save the selected session and its cleared unread dot, but no transcripts: writing every opened one stalls the app. */
  persistSelection(session: ManagedSession): Promise<void> {
    const run = this.writing.then(async () => {
      await this.persistStateFile();
      await saveSessionMeta(session);
    });
    this.writing = run.then(() => undefined, () => undefined);
    return run;
  }

  private async write(): Promise<void> {
    const { state } = this;
    await this.persistStateFile();
    await state.subagentTranscripts.flush();
    await Promise.all(
      [...state.sessions.values()].map(async (session) => {
        await saveSessionMeta(session);
        if (!state.hydrated.has(session.id)) return;
        await saveTranscript(session.id, state.transcripts.get(session.id) ?? []);
      }),
    );
  }

  /** Save what is only in memory: a change waiting for its debounce, and turns still running, which save when they end. */
  async persistUnsaved(): Promise<void> {
    if (this.timer) return this.persist();
    await this.writing;
    const { hydrated, transcripts } = this.state;
    await Promise.all(
      interruptedSessionIds(this.state)
        .filter((id) => hydrated.has(id))
        .map((id) => saveTranscript(id, transcripts.get(id) ?? [])),
    );
  }

  /** Debounced persist for high-frequency updates. */
  queuePersist(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.persist();
    }, 300);
  }

  async persistStateFile(): Promise<void> {
    const state: PersistedState = {
      version: 1,
      activeTabId: this.state.activeTabId ?? "",
      settings: getAppSettings(),
      pinned: this.state.railLists.pinnedIds.filter((id) => id !== this.state.homeId),
      unpinned: [...this.state.railLists.unpinnedIds],
      ...(this.state.homeId ? { homeId: this.state.homeId } : {}),
    };
    await saveState(state);
  }
}
