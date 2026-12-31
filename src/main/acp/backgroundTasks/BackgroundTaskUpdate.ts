import type { BackgroundTask } from "../../../shared/backgroundTask";

/** What an agent reported about one background task. `key` is the agent's own id for it. */
export type BackgroundTaskUpdate =
  | {
      type: "started";
      key: string;
      name: string;
      canStop: boolean;
      /** Set when the agent reports this task as a monitor. */
      kind?: "monitor";
      /** The tool call that started it, which may also stream its output. */
      toolCallId?: string;
      /** The file its output goes to. */
      outputPath?: string;
      /** The process to watch, for an agent that never reports the end. */
      pid?: number;
    }
  | { type: "output"; key: string; outputPath: string }
  | { type: "ended"; key: string; state: Exclude<BackgroundTask["state"], "running">; outputPath?: string };
