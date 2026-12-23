import { useLayoutEffect } from "react";
import type { SettingsSearchResult } from "./SettingsSearchResult";

/** Scroll to the setting picked from search and outline it briefly. */
export function useSearchResultHighlight(searchResult: SettingsSearchResult | null): void {
  useLayoutEffect(() => {
    if (!searchResult) return;
    const { target, panel } = searchResult;
    panel.focus({ preventScroll: true });
    if (target === panel) {
      panel.scrollTop = 0;
      return;
    }
    if (!panel.contains(target)) return;
    target.scrollIntoView({ block: "center", inline: "nearest" });
    const outline = "inset 0 0 0 2px var(--accent-2)";
    const highlight = target.animate([
      { boxShadow: outline },
      { boxShadow: outline, offset: 0.7 },
      { boxShadow: "inset 0 0 0 2px transparent" },
    ], 1800);
    return () => highlight.cancel();
  }, [searchResult]);
}
