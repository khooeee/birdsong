import { useEffect, useRef } from "react";
import { reportMoment } from "./reportMoment";

/** Time each session switch until the switched view has painted. The first tab is startup, not a switch. */
export function useSessionSwitchMoment(activeTabId: string | null): void {
  const seen = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (seen.current === undefined) {
      seen.current = activeTabId;
      return;
    }
    if (seen.current === activeTabId) return;
    seen.current = activeTabId;
    const startedAt = performance.now();
    const epoch = performance.timeOrigin + startedAt;
    let second = 0;
    const frame = (): void => {
      second += 1;
      if (second < 2) requestAnimationFrame(frame);
      else reportMoment("session-switch", performance.now() - startedAt, epoch);
    };
    requestAnimationFrame(frame);
  }, [activeTabId]);
}
