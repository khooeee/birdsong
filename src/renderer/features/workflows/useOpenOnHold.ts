import { useEffect } from "react";

const HOLD_MS = 600;

/** Opens a closed group once a dragged step rests on it for a moment, like a spring-loaded folder. */
export function useOpenOnHold(groupId: string | null, open: (id: string) => void) {
  useEffect(() => {
    if (!groupId) return;
    const timer = setTimeout(() => open(groupId), HOLD_MS);
    return () => clearTimeout(timer);
  }, [groupId, open]);
}
