import { readFileSync } from "node:fs";
import { isRecord } from "../../../shared/isRecord";
import type { TranscriptTurn } from "../../../shared/transcript";
import { isMissingFile } from "../../storage/isMissingFile";
import { parseJsonl } from "../../storage/parseJsonl";

function read(file: string): string {
  try {
    return readFileSync(file, "utf8");
  } catch (error) {
    if (isMissingFile(error)) return "";
    throw error;
  }
}

/** Reads a session's saved files in the search worker, where the storage modules can't ask Electron for paths. */
export const readSessionFiles = {
  details(metaFile: string): { title: string; agent: string } | null {
    const raw = read(metaFile);
    const meta: unknown = raw.trim() ? JSON.parse(raw) : null;
    if (!isRecord(meta) || typeof meta.agent !== "string") return null;
    return { title: typeof meta.title === "string" ? meta.title : "", agent: meta.agent };
  },

  transcript(transcriptFile: string): TranscriptTurn[] {
    return parseJsonl<TranscriptTurn>(read(transcriptFile));
  },
};
