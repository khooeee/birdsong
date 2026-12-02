import type { Session } from "../../shared/session";

/** Folders whose checked-out branch can link a pull request: the working folders and the session folder. */
export function sessionFolders(session: Session): string[] {
  return [...new Set([...session.workingFolders.map((folder) => folder.path), session.cwd].filter(Boolean))];
}
