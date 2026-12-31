import { useEffect, useState } from "react";
import type { BackgroundTask } from "../../../shared/backgroundTask";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";

const EVERY_MS = 1_000;

type Output = { text?: string; error?: string };

/** The end of a task's output, read again every second while it runs and the window is visible. */
export function useBackgroundTaskOutput(sessionId: string, { id, state }: BackgroundTask): Output {
  const [output, setOutput] = useState<Output>({});
  const running = state === "running";

  // Runs once more when the task ends, for its last lines.
  useEffect(() => {
    let timer: number | undefined;
    let reading = false;
    let stopped = false;
    const read = async () => {
      window.clearTimeout(timer);
      if (reading || document.hidden) return;
      reading = true;
      const next: Output = await window.birdsong.readBackgroundTask(sessionId, id).then(
        (text) => (text === null ? { error: "This output is no longer available." } : { text }),
        (error: unknown) => ({ error: ipcErrorMessage(error) }),
      );
      reading = false;
      if (stopped) return;
      setOutput((last) => (last.text === next.text && last.error === next.error ? last : next));
      if (running) timer = window.setTimeout(read, EVERY_MS);
    };
    void read();
    document.addEventListener("visibilitychange", read);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", read);
    };
  }, [sessionId, id, running]);

  return output;
}
