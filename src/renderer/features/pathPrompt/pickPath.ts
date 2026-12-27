import { remoteComputer } from "../computers/remoteComputer";
import { baseName } from "../editor/baseName";
import { pathPrompt } from "./pathPrompt";

/**
 * Choose a path on the computer whose sessions the window shows; null when cancelled. Native dialogs only see this
 * computer's files, so a remote window asks for the path as text.
 */
export const pickPath = {
  folder(start: string): Promise<string | null> {
    if (remoteComputer === null) return window.birdsong.pickFolder(start);
    return pathPrompt.ask({ title: "Add Folder", label: `Folder on ${remoteComputer}`, value: start, action: "Add" });
  },

  file(sessionId: string): Promise<string | null> {
    if (remoteComputer === null) return window.birdsong.pickSessionFile(sessionId);
    return pathPrompt.ask({ title: "Open File", label: `File on ${remoteComputer}`, value: "", action: "Open" });
  },

  /** Asks before replacing a file. `suggested` is an editor path, or a bare name for an untitled file. */
  async save(sessionId: string, suggested: string): Promise<string | null> {
    if (remoteComputer === null) return window.birdsong.pickSaveFile(sessionId, suggested);
    const typed = await pathPrompt.ask({
      title: "Save As", label: `File on ${remoteComputer}`, value: suggested, action: "Save",
    });
    if (typed === null) return null;
    const path = await window.birdsong.resolveSessionPath(sessionId, typed);
    const { kind } = await window.birdsong.readSessionFile(sessionId, path);
    return kind === "missing" || window.confirm(`${baseName(path)} already exists. Replace it?`) ? path : null;
  },
};
