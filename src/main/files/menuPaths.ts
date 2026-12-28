import * as path from "node:path";
import type { Session } from "../../shared/session";
import { workingFolderRoot } from "./workingFolderRoot";

/** The absolute paths a file's context menu copies and opens: its working folder and itself. */
export function menuPaths(session: Session, relPath: string): { root: string; file: string } {
  return { root: workingFolderRoot(session, relPath), file: path.resolve(session.cwd, relPath) };
}
