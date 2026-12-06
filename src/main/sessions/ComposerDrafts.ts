import * as fs from "node:fs/promises";
import type { ComposerDraft } from "../../shared/composerDraft";
import { isMissingFile } from "../storage/isMissingFile";
import { writeFileAtomic } from "../storage/writeFileAtomic";
import { sessionDraftPath } from "../storage/userDataPaths";

/** Save drafts in arrival order. A send only clears the revision it submitted. */
export class ComposerDrafts {
  private readonly writes = new Map<string, Promise<void>>();

  constructor(
    private readonly exists: (sessionId: string) => boolean,
    private readonly changed: (sessionId: string, draft: ComposerDraft) => void,
  ) {}

  async read(sessionId: string): Promise<ComposerDraft> {
    if (!this.exists(sessionId)) throw new Error("Session not found");
    try {
      return JSON.parse(await fs.readFile(sessionDraftPath(sessionId), "utf8")) as ComposerDraft;
    } catch (error) {
      if (isMissingFile(error)) return { text: "", revision: 0 };
      throw error;
    }
  }

  save(sessionId: string, text: string, onlyRevision?: number): Promise<ComposerDraft> {
    const run = (this.writes.get(sessionId) ?? Promise.resolve()).then(async () => {
      const current = await this.read(sessionId);
      if (onlyRevision !== undefined && current.revision !== onlyRevision) return current;
      if (current.text === text) return current;
      const draft = { text, revision: current.revision + 1 };
      await writeFileAtomic(sessionDraftPath(sessionId), JSON.stringify(draft), 0o600);
      this.changed(sessionId, draft);
      return draft;
    });
    const settled = run.then(() => {}, () => {});
    this.writes.set(sessionId, settled);
    void settled.then(() => {
      if (this.writes.get(sessionId) === settled) this.writes.delete(sessionId);
    });
    return run;
  }

  async clearSubmitted(sessionId: string, revision: unknown): Promise<void> {
    if (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision <= 0) return;
    // The prompt or shell command has already been accepted, even if clearing its draft fails.
    await this.save(sessionId, "", revision).catch((error) => console.warn("Could not clear composer draft:", error));
  }
}
