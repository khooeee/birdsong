import type { WebContents } from "electron";

const claims = new WeakMap<WebContents, Set<string>>();

/**
 * Chords an open renderer dialog handles itself, such as Cmd+Z in the paste preview,
 * so a native menu accelerator (Edit → Undo) does not take them first.
 */
export const claimedMenuShortcuts = {
  set(contents: WebContents, chords: string[]): void {
    if (chords.length) claims.set(contents, new Set(chords));
    else claims.delete(contents);
  },

  has(contents: WebContents, chord: string): boolean {
    return claims.get(contents)?.has(chord) ?? false;
  },
};
