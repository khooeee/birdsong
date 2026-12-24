import { readdirSync, readFileSync, statSync } from "node:fs";
import * as path from "node:path";
import { isStoredImageName } from "../images/isStoredImageName";
import { isMissingFile } from "../storage/isMissingFile";
import type { HistoryScan, HistoryScanRequest, HistorySession } from "./HistoryScan";

const IMAGE_NAMES = /[a-f0-9]{64}\.(?:png|jpg|gif|webp)/g;

function filesIn(dir: string, recursive = false) {
  try {
    return readdirSync(dir, { withFileTypes: true, recursive });
  } catch (error) {
    if (isMissingFile(error)) return [];
    throw error;
  }
}

function sizeOf(file: string): number {
  return statSync(file, { throwIfNoEntry: false })?.size ?? 0;
}

/** True when `file` holds something the user would miss; a file that can't be read counts too. */
function holds(file: string, isWorthKeeping: (value: any) => boolean): boolean {
  try {
    return isWorthKeeping(JSON.parse(readFileSync(file, "utf8")));
  } catch (error) {
    return !isMissingFile(error);
  }
}

function scanSession(id: string, dir: string, withImages: boolean): HistorySession {
  const files = filesIn(dir, true).filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name));
  const used = statSync(path.join(dir, "transcript.jsonl"), { throwIfNoEntry: false });
  const hasMeta = files.includes(path.join(dir, "meta.json"));
  const images = new Set<string>();
  if (withImages) {
    for (const file of files) {
      if (!file.endsWith(".jsonl")) continue;
      // Image names are ASCII, and latin1 is the fastest way to read a file as text.
      for (const [name] of readFileSync(file, "latin1").matchAll(IMAGE_NAMES)) images.add(name);
    }
  }
  return {
    id,
    bytes: files.reduce((total, file) => total + sizeOf(file), 0),
    usedAt: used?.mtimeMs ?? Date.now(),
    kept: !used || !hasMeta ||
      holds(path.join(dir, "draft.json"), (draft) => !!draft.text.trim()) ||
      // Desktop-only bookmarks were saved as a bare array.
      holds(path.join(dir, "bookmarks.json"), (saved) => (Array.isArray(saved) ? saved : saved.bookmarks).length > 0),
    images: [...images],
  };
}

/** Measure every session folder, stored image and the search index. Throws rather than return part of the history. */
export function scanHistory({ sessionsDir, imagesDir, indexPath, withImages }: HistoryScanRequest): HistoryScan {
  return {
    sessions: filesIn(sessionsDir)
      .filter((entry) => entry.isDirectory())
      .map(({ name }) => scanSession(name, path.join(sessionsDir, name), withImages)),
    images: new Map(filesIn(imagesDir)
      .filter(({ name }) => isStoredImageName(name))
      .map(({ name }) => [name, sizeOf(path.join(imagesDir, name))])),
    indexBytes: ["", "-wal"].reduce((total, suffix) => total + sizeOf(indexPath + suffix), 0),
  };
}
