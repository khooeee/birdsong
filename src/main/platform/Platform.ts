import type { SecretCipher } from "./SecretCipher";

/**
 * What sessions and the control server need from the program they run in: the desktop app (Electron) or
 * `birdsong-server` (plain Node). Nothing they import may import `electron`; the server's build fails if it does.
 */
export interface Platform {
  readonly version: string;
  /** Birdsong's data folder, the same for both programs. Only one of them can use it at a time. */
  readonly dataDir: string;
  /** The folder whose `node_modules` holds the ACP adapters. */
  readonly adaptersDir: string;
  /** The folder with `pi-mcp`. */
  readonly assetsDir: string;
  readonly secrets: SecretCipher;
  /** Move a file or folder to the Trash. */
  trash(path: string): Promise<void>;
  /** While on, stop the computer idle-sleeping on power. */
  keepAwake(on: boolean): void;
  /** Calls `listener` when the computer wakes, since timers stall during sleep. Returns the stop. */
  onWake(listener: () => void): () => void;
  /** Calls `listener` when the user may be back from a terminal, where they sign in to `gh`. */
  onReturn(listener: () => void): void;
  /** Ask for (or confirm) access to this computer's own microphone; throws when it is off. */
  allowMic(): Promise<void>;
}
