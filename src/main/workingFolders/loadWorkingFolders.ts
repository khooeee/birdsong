import * as path from "node:path";
import type { WorkingFolder } from "../../shared/workingFolder";
import { isRecord } from "../../shared/isRecord";

/** Parse saved registrations. Folder availability is checked when the list is used. */
export function loadWorkingFolders(value: unknown): WorkingFolder[] {
  if (!Array.isArray(value)) return [];
  const ids = new Set<string>();
  const paths = new Set<string>();
  return value.filter((folder): folder is WorkingFolder => {
    if (!isRecord(folder) || typeof folder.id !== "string" || !folder.id
      || typeof folder.path !== "string" || !path.isAbsolute(folder.path)) return false;
    if (ids.has(folder.id) || paths.has(folder.path)) return false;
    ids.add(folder.id);
    paths.add(folder.path);
    return true;
  }).map(({ id, path: folderPath }) => ({ id, path: folderPath }));
}
