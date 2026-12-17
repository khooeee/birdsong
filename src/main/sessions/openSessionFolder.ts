import { shell } from "electron";
import { sessionDir } from "../storage/userDataPaths";

/** Open the folder holding the session's saved data (transcript, draft, bookmarks) in Finder. */
export async function openSessionFolder(sessionId: string): Promise<void> {
  const error = await shell.openPath(sessionDir(sessionId));
  if (error) throw new Error(error);
}
