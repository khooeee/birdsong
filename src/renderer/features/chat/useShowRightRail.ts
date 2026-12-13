import { useInsertionEffect } from "react";
import { rightRailWidth } from "./rightRailWidth";

/**
 * Set the rail's CSS width before either pane restores scroll. Strict Mode replays layout
 * effects on mount. Hiding the rail during that replay would widen the transcript and
 * clamp its restored scroll position to the shorter layout's bottom.
 */
export function useShowRightRail(tabId: string): void {
  useInsertionEffect(() => {
    rightRailWidth.show(tabId);
    return () => {
      rightRailWidth.hide();
    };
  }, [tabId]);
}
