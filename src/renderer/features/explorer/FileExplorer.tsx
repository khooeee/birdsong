import { useCallback, useEffect, useState } from "react";
import type { Session } from "../../../shared/session";
import { FindInFiles } from "../findInFiles/FindInFiles";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { dialogOpen } from "../shortcuts/dialogOpen";
import { FileTree } from "./FileTree";
import { useExplorerRestored } from "./useExplorerRestored";
import { useWorkingFolderActions } from "./useWorkingFolderActions";
import { useSessionFileWatch } from "./useSessionFileWatch";
import "./explorer.css";
import { listenForWindowEvents } from "../shortcuts/listenForWindowEvents";

/** The session's ordered working folders and their files. Key it by session id. */
export function FileExplorer({ session }: { session: Session }) {
  const restored = useExplorerRestored(session.id);
  useSessionFileWatch(session.id, session.workingFolders);
  const { add, pick, remove, move, picking, error } = useWorkingFolderActions(session.id, session.cwd);
  const [searching, setSearching] = useState(false);
  const closeSearch = useCallback(() => setSearching(false), []);
  const openSearch = useCallback(() => {
    if (!dialogOpen()) setSearching(true);
  }, []);
  useEffect(() => listenForWindowEvents({ "birdsong:find-in-files": openSearch }), [openSearch]);
  const find = useKeybindingHints()("findInFiles", "Find in Files");
  if (searching) return <FindInFiles sessionId={session.id} folders={session.workingFolders} onClose={closeSearch} />;
  return (
    <div className="explorer">
      <div className="explorer-header working-folders-header">
        <span>Working Folders</span>
        <div className="explorer-header-actions">
          <button type="button" onClick={openSearch} title={find.tooltip} aria-keyshortcuts={find.keys} aria-label="Find in Files">Find</button>
          <button type="button" onClick={pick} disabled={picking} title="Add Working Folder" aria-label="Add Working Folder">+</button>
        </div>
      </div>
      {error ? <div className="explorer-empty" role="alert">{error}</div> : null}
      {session.workingFolders.length === 0 ? <div className="explorer-empty">Add a working folder to browse files.</div> : null}
      {restored ? (
        <FileTree sessionId={session.id} folders={session.workingFolders} onAdd={add} onRemove={remove} onMove={move} />
      ) : null}
    </div>
  );
}
