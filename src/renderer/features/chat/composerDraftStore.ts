import type { ComposerDraft } from "../../../shared/composerDraft";
import type { PromptSuggestion } from "../../../shared/promptSuggestion";
import { listenerSet } from "../../../shared/listenerSet";

type Entry = {
  saved?: ComposerDraft;
  pending?: { text: string };
  suggestion?: PromptSuggestion;
  dismissedSuggestion?: string;
  timer?: ReturnType<typeof setTimeout>;
  writing?: Promise<void>;
};

function pendingKey(id: string): string {
  return `birdsong:pending-composer-draft:${id}`;
}

/** Per-session draft state kept outside React so typing does not update the transcript. */
class ComposerDraftStore {
  private readonly entries = new Map<string, Entry>();
  readonly changes = listenerSet<[sessionId: string]>();

  private entry(id: string): Entry {
    const existing = this.entries.get(id);
    if (existing) return existing;
    let pending: Entry["pending"];
    try {
      const text = localStorage.getItem(pendingKey(id));
      if (text !== null) pending = { text };
    } catch (error) {
      console.warn("Could not read pending composer draft:", error);
    }
    const entry = { pending };
    this.entries.set(id, entry);
    return entry;
  }

  ownText(id: string): string {
    const { pending, saved } = this.entry(id);
    return pending?.text ?? saved?.text ?? "";
  }

  text(id: string): string {
    const { suggestion, dismissedSuggestion } = this.entry(id);
    return this.ownText(id) || (suggestion?.id !== dismissedSuggestion ? suggestion?.text ?? "" : "");
  }

  suggest(id: string, suggestion: PromptSuggestion | undefined): void {
    const entry = this.entry(id);
    if (entry.suggestion?.id === suggestion?.id) return;
    entry.suggestion = suggestion;
    this.changes.notify(id);
  }

  edit(id: string, text: string, showSuggestion = false): void {
    const entry = this.entry(id);
    entry.dismissedSuggestion = showSuggestion ? undefined : entry.suggestion?.id;
    this.setPending(id, { text });
    this.changes.notify(id);
    clearTimeout(entry.timer);
    entry.timer = setTimeout(() => void this.flush(id), 300);
  }

  receive(id: string, draft: ComposerDraft): void {
    const entry = this.entry(id);
    if (entry.saved && draft.revision <= entry.saved.revision) return;
    entry.saved = draft;
    this.changes.notify(id);
  }

  async load(id: string): Promise<void> {
    try {
      this.receive(id, await window.birdsong.readComposerDraft(id));
    } catch (error) {
      console.warn("Could not read composer draft:", error);
    }
    await this.flush(id);
  }

  flush(id: string): Promise<void> {
    const entry = this.entry(id);
    clearTimeout(entry.timer);
    if (entry.writing) return entry.writing;
    if (!entry.pending) return Promise.resolve();
    const writing = this.writePending(id, entry).finally(() => { entry.writing = undefined; });
    entry.writing = writing;
    return writing;
  }

  async flushAll(): Promise<void> {
    await Promise.all([...this.entries.keys()].map((id) => this.flush(id)));
  }

  async submit(id: string, text: string, send: (revision?: number) => Promise<void>): Promise<void> {
    const entry = this.entry(id);
    const pending = entry.pending;
    const suggestion = entry.suggestion?.id;
    await this.flush(id);
    const revision = entry.saved?.text === text ? entry.saved.revision : undefined;
    await send(revision);
    if (pending === entry.pending && pending?.text === text) this.setPending(id, undefined);
    if (entry.saved?.revision === revision && revision !== undefined) entry.saved = { text: "", revision };
    if (entry.suggestion?.id === suggestion) entry.dismissedSuggestion = suggestion;
    this.changes.notify(id);
  }

  private setPending(id: string, pending: Entry["pending"]): void {
    this.entry(id).pending = pending;
    try {
      if (pending) localStorage.setItem(pendingKey(id), pending.text);
      else localStorage.removeItem(pendingKey(id));
    } catch (error) {
      console.warn("Could not cache pending composer draft:", error);
    }
  }

  private async writePending(id: string, entry: Entry): Promise<void> {
    while (entry.pending) {
      const pending = entry.pending;
      try {
        this.receive(id, await window.birdsong.saveComposerDraft(id, pending.text));
      } catch (error) {
        console.warn("Could not sync composer draft:", error);
        return;
      }
      if (entry.pending === pending) this.setPending(id, undefined);
      this.changes.notify(id);
    }
  }
}

export const composerDraftStore = new ComposerDraftStore();
