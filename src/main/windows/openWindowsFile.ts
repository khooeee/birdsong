import { readFile } from "node:fs/promises";
import { isRecord } from "../../shared/isRecord";
import { openWindowsPath } from "../storage/userDataPaths";
import { writeFileAtomic } from "../storage/writeFileAtomic";

/** The windows open when Birdsong last ran, to open them again. */
export type OpenWindows = {
  /** This computer's own. */
  own: boolean;
  /** Ids of the other computers. */
  computers: string[];
};

export const openWindowsFile = {
  async read(): Promise<OpenWindows> {
    try {
      const saved: unknown = JSON.parse(await readFile(openWindowsPath(), "utf8"));
      if (isRecord(saved) && Array.isArray(saved.computers)) {
        return { own: saved.own === true, computers: saved.computers.filter((id) => typeof id === "string") };
      }
    } catch {
      // The first launch, or a file that can't be read.
    }
    return { own: true, computers: [] };
  },

  write(open: OpenWindows): void {
    writeFileAtomic(openWindowsPath(), `${JSON.stringify(open)}\n`)
      .catch((error: unknown) => console.warn("[windows] could not save the open windows:", error));
  },
};
