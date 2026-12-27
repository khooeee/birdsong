import { watch, type FSWatcher } from "node:fs";
import * as path from "node:path";
import type { WorkingFolder } from "../../shared/workingFolder";
import { errorMessage } from "../../shared/errorMessage";
import type { IpcCaller } from "../ipc/IpcCaller";
import { asarWatchCrashWorkaround } from "./asarWatchCrashWorkaround";

const DEBOUNCE_MS = 150;
const MAX_PATHS = 500;

interface Watch {
  sessionId: string;
  folder: WorkingFolder;
  watcher: FSWatcher;
  pending: Set<string>;
  overflow: boolean;
  timer: NodeJS.Timeout | null;
}

/** One recursive watch per visible session root, shared by the windows showing it. File identities are absolute across roots. */
export class SessionFileWatcher {
  private readonly watches = new Map<string, Watch>();
  /** The windows showing each session's files. */
  private readonly callers = new Map<string, Set<IpcCaller>>();
  private readonly known = new WeakSet<IpcCaller>();

  constructor(private readonly checkRoot: (sessionId: string, folder: WorkingFolder) => void) {}

  watch(sessionId: string, folders: WorkingFolder[], caller: IpcCaller): void {
    if (caller.closed.aborted) return;
    const callers = this.callers.get(sessionId) ?? new Set();
    this.callers.set(sessionId, callers);
    callers.add(caller);
    if (!this.known.has(caller)) {
      this.known.add(caller);
      caller.closed.addEventListener("abort", () => {
        for (const id of [...this.callers.keys()]) this.unwatch(id, caller);
      }, { once: true });
    }
    this.refresh(sessionId, folders);
  }

  refresh(sessionId: string, folders: WorkingFolder[]): void {
    if (!this.callers.has(sessionId)) return;
    for (const [key, entry] of this.watches) {
      if (entry.sessionId !== sessionId) continue;
      if (!folders.includes(entry.folder)) this.close(key);
    }
    for (const folder of folders) this.start(sessionId, folder);
  }

  /** Stop for one window; the watch ends with the last one. */
  unwatch(sessionId: string, caller: IpcCaller): void {
    const callers = this.callers.get(sessionId);
    if (!callers?.delete(caller) || callers.size) return;
    this.end(sessionId);
  }

  dispose(): void {
    for (const sessionId of [...this.callers.keys()]) this.end(sessionId);
  }

  private end(sessionId: string): void {
    this.callers.delete(sessionId);
    for (const [key, entry] of this.watches) {
      if (entry.sessionId === sessionId) this.close(key);
    }
  }

  private send(sessionId: string, folderId: string, paths: string[] | null): void {
    for (const caller of this.callers.get(sessionId) ?? []) caller.send("files:changed", { sessionId, folderId, paths });
  }

  private start(sessionId: string, folder: WorkingFolder): void {
    const key = `${sessionId}\0${folder.id}`;
    if (this.watches.has(key)) return;
    let watcher: FSWatcher;
    try {
      watcher = watch(folder.path, { recursive: true, ignore: asarWatchCrashWorkaround }, (_event, filename) => {
        const entry = this.watches.get(key);
        if (entry?.watcher !== watcher) return;
        if (filename) {
          const relative = String(filename).split(path.sep).join("/");
          if (relative.startsWith(".git/") || (relative === ".git" && path.basename(folder.path) !== ".git")) return;
          if (entry.pending.size < MAX_PATHS) entry.pending.add(path.join(folder.path, relative).split(path.sep).join("/"));
          else entry.overflow = true;
        } else entry.overflow = true;
        entry.timer ??= setTimeout(() => this.flush(key), DEBOUNCE_MS);
      });
    } catch (err) {
      this.handleWatchError(sessionId, folder, "cannot watch", err);
      return;
    }
    watcher.on("error", (err) => {
      if (this.watches.get(key)?.watcher !== watcher) return;
      this.close(key);
      this.handleWatchError(sessionId, folder, "stopped watching", err);
      this.send(sessionId, folder.id, null);
    });
    this.watches.set(key, { sessionId, folder, watcher, pending: new Set(), overflow: false, timer: null });
  }

  private handleWatchError(sessionId: string, folder: WorkingFolder, action: string, err: unknown): void {
    const { code } = err as NodeJS.ErrnoException;
    if (code !== "ENOENT" && code !== "ENOTDIR") {
      console.warn(`[files] ${action} ${folder.path}:`, errorMessage(err));
    }
    this.checkRoot(sessionId, folder);
  }

  private close(key: string): void {
    const entry = this.watches.get(key);
    if (!entry) return;
    this.watches.delete(key);
    if (entry.timer) clearTimeout(entry.timer);
    entry.watcher.close();
  }

  private flush(key: string): void {
    const entry = this.watches.get(key);
    if (!entry) return;
    const paths = entry.overflow ? null : [...entry.pending];
    entry.pending.clear();
    entry.overflow = false;
    entry.timer = null;
    // macOS can report a root move or deletion as a change event.
    this.checkRoot(entry.sessionId, entry.folder);
    this.send(entry.sessionId, entry.folder.id, paths);
  }
}
