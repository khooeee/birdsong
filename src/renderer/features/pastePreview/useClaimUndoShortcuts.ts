import { useEffect } from "react";
import { isMac } from "../shortcuts/isMac";

const UNDO_CHORDS = isMac ? ["Meta+Z", "Shift+Meta+Z"] : ["Control+Z", "Control+Shift+Z", "Control+Y"];

/** While mounted, undo and redo chords reach the renderer instead of the Edit menu. */
export function useClaimUndoShortcuts(): void {
  useEffect(() => {
    window.birdsong.claimMenuShortcuts(UNDO_CHORDS);
    return () => window.birdsong.claimMenuShortcuts([]);
  }, []);
}
