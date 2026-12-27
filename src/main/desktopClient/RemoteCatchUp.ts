import type { BirdsongEvents } from "../../shared/birdsongEvents";
import type { HostChannel } from "../../shared/desktopLink/ipcChannels";
import type { TranscriptTurn } from "../../shared/transcript";

type Deps = {
  call: (channel: HostChannel, args: readonly unknown[]) => Promise<unknown>;
  send: <K extends keyof BirdsongEvents>(channel: K, payload: BirdsongEvents[K]) => void;
};

/**
 * Brings a remote window up to date after a lost connection. A new connection knows nothing of the old one, so what
 * the window follows is asked for again and handed to it as if it had just changed. The session list comes by itself.
 */
export class RemoteCatchUp {
  private readonly watched = new Set<string>();
  private readonly subagents = new Map<string, { sessionId: string; subagentId: string }>();

  constructor(private readonly deps: Deps) {}

  /** The window made this request, so it may have to be made again. */
  note(channel: HostChannel, [first, second]: readonly unknown[]): void {
    const sessionId = String(first);
    if (channel === "files:watch") this.watched.add(sessionId);
    if (channel === "files:unwatch") this.watched.delete(sessionId);
    if (channel === "subagent:transcript") {
      const subagentId = String(second);
      this.subagents.set(`${sessionId}/${subagentId}`, { sessionId, subagentId });
    }
  }

  /** `activeId` is the session on screen; the window loads others again when it opens them. */
  async run(activeId: string | null): Promise<void> {
    const { call, send } = this.deps;
    const steps: Promise<void>[] = [...this.watched].map(async (sessionId) => {
      await call("files:watch", [sessionId]);
      send("files:changed", { sessionId, folderId: "", paths: null });
    });
    if (activeId) steps.push(...this.openSession(activeId));
    for (const result of await Promise.allSettled(steps)) {
      if (result.status === "rejected") console.warn("[remote window] could not catch up:", result.reason);
    }
  }

  private openSession(sessionId: string): Promise<void>[] {
    const { call, send } = this.deps;
    const load = async <T>(channel: HostChannel, use: (value: T) => void) => use((await call(channel, [sessionId])) as T);
    return [
      load("transcript:get", (turns: TranscriptTurn[]) => send("transcript:reset", { sessionId, turns })),
      load("composerDraft:read", (draft: BirdsongEvents["composerDraft:changed"]["draft"]) =>
        send("composerDraft:changed", { sessionId, draft })),
      load("bookmarks:read", (snapshot: BirdsongEvents["bookmarks:changed"]["snapshot"]) =>
        send("bookmarks:changed", { sessionId, snapshot })),
      ...[...this.subagents.values()].filter((key) => key.sessionId === sessionId).map(async (key) => {
        const turns = (await call("subagent:transcript", [sessionId, key.subagentId])) as TranscriptTurn[];
        for (const turn of turns) send("subagent:turn", { ...key, turn });
      }),
    ];
  }
}
