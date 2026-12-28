import * as fs from "node:fs/promises";
import * as path from "node:path";
import { workingFolderRoot } from "./workingFolderRoot";
import type { HostIpc } from "../ipc/HostIpc";
import type { SessionManager } from "../sessions/SessionManager";
import { parsePersistedExplorer } from "../storage/parsePersistedExplorer";
import { loadSessionExplorer, saveSessionExplorer } from "../storage/sessionExplorer";
import { listSessionDir } from "./listSessionDir";
import { listSessionFiles } from "./listSessionFiles";
import { menuPaths } from "./menuPaths";
import { readSessionFile } from "./readSessionFile";
import { registerFindInFilesIpc } from "./registerFindInFilesIpc";
import { renameSessionFile } from "./renameSessionFile";
import { SessionFileWatcher } from "./SessionFileWatcher";
import { trashSessionFile } from "./trashSessionFile";
import { writeSessionFile } from "./writeSessionFile";
import { listGitDiff } from "../git/listGitDiff";
import { getGithubRepoUrl } from "../git/getGithubRepoUrl";
import { readGitPatch } from "../git/readGitPatch";
import type { GitDiffScope } from "../../shared/gitDiff";

/** File explorer and editor channels any window can use. Returns the watcher to dispose on quit. */
export function registerFileIpc(ipc: HostIpc, sessions: SessionManager): SessionFileWatcher {
  const watcher = new SessionFileWatcher((sessionId, folder) => {
    void sessions.workingFolders.pruneMissing(sessionId, folder);
  });
  const sessionOf = (sessionId: string) => {
    const session = sessions.getSession(sessionId);
    if (!session) throw new Error("This agent session no longer exists.");
    return session;
  };

  const cwdOf = (sessionId: string) => sessionOf(sessionId).cwd;
  registerFindInFilesIpc(ipc, sessionOf);
  ipc.handle("git:githubRepo", (_e, id: string) => getGithubRepoUrl(cwdOf(id)));
  ipc.handle("git:diff", (_e, id: string, scope: GitDiffScope) =>
    listGitDiff(sessionOf(id).workingFolders, scope));
  ipc.handle("git:patch", (_e, id: string, root: string, file: string, oldPath: string | undefined,
    scope: GitDiffScope, fullContext: boolean) =>
    readGitPatch(sessionOf(id).workingFolders, root, file, oldPath, scope, fullContext));
  ipc.handle("folders:add", (_e, id: string, folder: string) => sessions.workingFolders.add(id, folder));
  ipc.handle("folders:remove", (_e, id: string, folderId: string) => sessions.workingFolders.remove(id, folderId));
  ipc.handle("folders:move", (_e, id: string, folderId: string, beforeId?: string) =>
    sessions.workingFolders.move(id, folderId, beforeId));
  ipc.handle("files:resolve", async (_e, id: string, file: string) => {
    const cwd = cwdOf(id);
    const root = await fs.realpath(cwd).catch(() => path.resolve(cwd));
    return path.resolve(root, file).split(path.sep).join("/");
  });

  ipc.handle("files:list", (_e, sessionId: string, relPath: string) =>
    listSessionDir(workingFolderRoot(sessionOf(sessionId), relPath), relPath),
  );
  ipc.handle("files:listAll", async (_e, sessionId: string) => {
    const results = await Promise.allSettled(sessionOf(sessionId).workingFolders.map(async (folder) =>
      (await listSessionFiles(folder.path)).map((file) => path.join(folder.path, file).split(path.sep).join("/")),
    ));
    return [...new Set(results.flatMap((result) => result.status === "fulfilled" ? result.value : []))];
  });
  ipc.handle("files:read", (_e, sessionId: string, relPath: string) =>
    readSessionFile(cwdOf(sessionId), relPath),
  );
  ipc.handle(
    "files:write",
    (_e, sessionId: string, relPath: string, text: string, baseMtimeMs: number | null) =>
      writeSessionFile(cwdOf(sessionId), relPath, text, baseMtimeMs),
  );
  ipc.handle("files:menuPaths", (_e, sessionId: string, relPath: string) => menuPaths(sessionOf(sessionId), relPath));
  ipc.handle("files:rename", (_e, sessionId: string, relPath: string, name: string) =>
    renameSessionFile(workingFolderRoot(sessionOf(sessionId), relPath, true), relPath, name),
  );
  ipc.handle("files:trash", (caller, sessionId: string, relPath: string, unsaved: boolean) =>
    trashSessionFile(caller, workingFolderRoot(sessionOf(sessionId), relPath, true), relPath, unsaved),
  );
  ipc.handle("files:watch", (caller, sessionId: string) => {
    watcher.watch(sessionId, sessionOf(sessionId).workingFolders, caller);
    return sessions.workingFolders.pruneMissing(sessionId);
  });
  ipc.handle("files:unwatch", (caller, sessionId: string) => {
    watcher.unwatch(sessionId, caller);
  });
  sessions.subscribe((channel, payload) => {
    if (channel !== "sessions:changed") return;
    const { pinned, unpinned } = payload;
    for (const session of [...pinned, ...unpinned]) watcher.refresh(session.id, session.workingFolders);
  });
  // Session ids name folders on disk; only ids of known sessions get through.
  ipc.handle("files:getExplorer", async (_e, sessionId: string) => {
    cwdOf(sessionId);
    return loadSessionExplorer(sessionId);
  });
  ipc.handle("files:saveExplorer", async (_e, sessionId: string, state: unknown) => {
    cwdOf(sessionId);
    const parsed = parsePersistedExplorer(state);
    if (parsed) await saveSessionExplorer(sessionId, parsed);
  });
  return watcher;
}
