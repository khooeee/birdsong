import { useEffect, useState } from "react";
import type { SystemLoad } from "../../../shared/systemLoad";
import { pollWhileVisible } from "../layout/pollWhileVisible";

const EVERY_MS = 3_000;

/** CPU and memory use, read while the window is visible. Null until the first reading, and while there is none to get. */
export function useSystemLoad(): SystemLoad | null {
  const [load, setLoad] = useState<SystemLoad | null>(null);

  useEffect(() => pollWhileVisible(async (stopped) => {
    const next = await window.birdsong.readSystemLoad().catch(() => null);
    if (!stopped()) setLoad(next);
  }, EVERY_MS), []);

  return load;
}
