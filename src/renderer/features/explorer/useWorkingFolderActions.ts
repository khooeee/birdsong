import { useCallback, useState } from "react";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import { pickPath } from "../pathPrompt/pickPath";

/** Edit the Files list through the main process. */
export function useWorkingFolderActions(sessionId: string, cwd: string) {
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const add = useCallback(async () => {
    setPicking(true);
    setError(null);
    try {
      const path = await pickPath.folder(cwd);
      if (path) await window.birdsong.addWorkingFolder(sessionId, path);
    } catch (err) {
      setError(ipcErrorMessage(err));
    } finally {
      setPicking(false);
    }
  }, [sessionId, cwd]);
  const remove = useCallback(async (folderId: string) => {
    setError(null);
    try {
      await window.birdsong.removeWorkingFolder(sessionId, folderId);
    } catch (err) {
      setError(ipcErrorMessage(err));
    }
  }, [sessionId]);
  const move = useCallback(async (folderId: string, beforeId?: string) => {
    setError(null);
    try {
      await window.birdsong.moveWorkingFolder(sessionId, folderId, beforeId);
    } catch (err) {
      setError(ipcErrorMessage(err));
    }
  }, [sessionId]);
  return { add, remove, move, picking, error };
}
