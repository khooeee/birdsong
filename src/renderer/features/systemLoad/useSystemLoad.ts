import { useEffect, useState } from "react";
import type { SystemLoad } from "../../../shared/systemLoad";

const EVERY_MS = 3_000;

/** CPU and memory use, read while the window is visible. Null until the first reading, and while there is none to get. */
export function useSystemLoad(): SystemLoad | null {
  const [load, setLoad] = useState<SystemLoad | null>(null);

  useEffect(() => {
    let timer: number | undefined;
    let reading = false;
    let stopped = false;
    const read = async () => {
      window.clearTimeout(timer);
      if (reading || document.hidden) return;
      reading = true;
      const next = await window.birdsong.readSystemLoad().catch(() => null);
      reading = false;
      if (stopped) return;
      setLoad(next);
      timer = window.setTimeout(read, EVERY_MS);
    };
    void read();
    document.addEventListener("visibilitychange", read);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", read);
    };
  }, []);

  return load;
}
