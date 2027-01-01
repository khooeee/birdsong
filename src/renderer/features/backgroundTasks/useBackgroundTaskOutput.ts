import { useEffect, useState } from "react";
import type { BackgroundTask } from "../../../shared/backgroundTask";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import { pollWhileVisible } from "../layout/pollWhileVisible";

const EVERY_MS = 1_000;

type Output = { text?: string; error?: string };

/** The end of a task's output, read again every second while it runs and the window is visible. */
export function useBackgroundTaskOutput(sessionId: string, { id, state }: BackgroundTask): Output {
  const [output, setOutput] = useState<Output>({});
  const running = state === "running";

  // Runs once more when the task ends, for its last lines.
  useEffect(() => pollWhileVisible(async (stopped) => {
    const next: Output = await window.birdsong.readBackgroundTask(sessionId, id).then(
      (text) => (text === null ? { error: "This output is no longer available." } : { text }),
      (error: unknown) => ({ error: ipcErrorMessage(error) }),
    );
    if (stopped()) return;
    setOutput((last) => (last.text === next.text && last.error === next.error ? last : next));
  }, running ? EVERY_MS : undefined), [sessionId, id, running]);

  return output;
}
