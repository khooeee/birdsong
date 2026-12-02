import type { GitDiffHunk, GitDiffLine } from "../../../shared/gitDiff";
import { diffHunkRows } from "./diffHunkRows";

/** A contiguous selection of diff rows, tracked as an anchor row plus the focused row. */
export interface DiffSelection {
  anchor: number;
  focus: number;
}

export function applyGutterClick(selection: DiffSelection | null, row: number, extend: boolean): DiffSelection {
  if (extend && selection) return { anchor: selection.anchor, focus: row };
  return { anchor: row, focus: row };
}

export function normalizeSelection(selection: DiffSelection): { start: number; end: number } {
  return selection.anchor <= selection.focus
    ? { start: selection.anchor, end: selection.focus }
    : { start: selection.focus, end: selection.anchor };
}

function flattenRows(hunks: GitDiffHunk[], split: boolean): Array<{ left?: GitDiffLine; right?: GitDiffLine }> {
  return hunks.flatMap((hunk) => diffHunkRows(hunk.lines, split));
}

/** The selected rows' prompt lines: added text when paired, removed text when the line is gone. */
export function selectedPromptLines(hunks: GitDiffHunk[], split: boolean, selection: DiffSelection): GitDiffLine[] {
  const { start, end } = normalizeSelection(selection);
  return flattenRows(hunks, split).slice(start, end + 1)
    .map((row) => row.right ?? row.left)
    .filter((line): line is GitDiffLine => line !== undefined && line.kind !== "note");
}

/** Build the markdown block "path:lines + fenced code" for the selected rows, or null when empty. */
export function buildPromptBlock(path: string, hunks: GitDiffHunk[], split: boolean, selection: DiffSelection): string | null {
  const lines = selectedPromptLines(hunks, split, selection);
  if (!lines.length) return null;
  const numbers = lines.map((line) => line.newLine ?? line.oldLine).filter((n): n is number => n !== undefined);
  const first = numbers[0];
  const last = numbers[numbers.length - 1];
  const label = first === undefined ? path : `${path}:${first}${last !== undefined && last !== first ? `-${last}` : ""}`;
  return `\`${label}\`\n\`\`\`\n${lines.map((line) => line.text).join("\n")}\n\`\`\``;
}
