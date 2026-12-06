import type { PersistedState } from "../../shared/persistedState";
import { saveState } from "../storage/persist";
import { getAppSettings } from "../appSettings";
import { metaFromSession } from "../storage/metaFromSession";
import { saveSessionMeta } from "../storage/sessionMeta";
import { saveTranscript } from "../storage/sessionTranscripts";
import type { SessionState } from "./SessionState";

/** Writes app state, session meta and transcripts to disk. */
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

  private async write(): Promise<void> {
    const { state } = this;
    await this.persistStateFile();
    await state.subagentTranscripts.flush();
    await Promise.all(
      [...state.sessions.values()].map(async (session) => {
        await saveSessionMeta(session.id, metaFromSession(session));
        if (!state.hydrated.has(session.id)) return;
        await saveTranscript(session.id, state.transcripts.get(session.id) ?? []);
      }),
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
    const snoozedUntil = Object.fromEntries(
      this.state.railLists.unpinnedIds.flatMap((id) => {
        const until = this.state.sessions.get(id)?.snoozedUntil;
        return until === undefined ? [] : [[id, until] as const];
      }),
    );
    const snoozedPullRequests = Object.fromEntries(
      this.state.railLists.unpinnedIds.flatMap((id) => {
        const watch = this.state.sessions.get(id)?.snoozedPullRequest;
        return watch ? [[id, watch] as const] : [];
      }),
    );
    const snoozePrompts = Object.fromEntries(
      this.state.railLists.unpinnedIds.flatMap((id) => {
        const prompts = this.state.sessions.get(id)?.snoozePrompts;
        return prompts ? [[id, prompts] as const] : [];
      }),
    );
    const state: PersistedState = {
      version: 1,
      activeTabId: this.state.activeTabId ?? "",
      settings: getAppSettings(),
      pinned: [...this.state.railLists.pinnedIds],
      unpinned: [...this.state.railLists.unpinnedIds],
      ...(Object.keys(snoozedUntil).length ? { snoozedUntil } : {}),
      ...(Object.keys(snoozedPullRequests).length ? { snoozedPullRequests } : {}),
      ...(Object.keys(snoozePrompts).length ? { snoozePrompts } : {}),
      ...(this.state.homeId ? { homeId: this.state.homeId } : {}),
    };
    await saveState(state);
  }
}
