import type { BrowserWindow } from "electron";
import type { AppSettings } from "../../shared/appSettings";
import type { HostIpc } from "../ipc/HostIpc";
import type { EngineAlert } from "../notifications/EngineAlert";
import type { MicHolder } from "../voice/MicHolder";

/** What the engine asks of the program around it. The server, which has no window, leaves out most of it. */
export interface Program {
  /** Whether scheduled crons may start now. */
  cronsMayRun: () => boolean;
  /** Told whether other devices rely on this computer being reachable. */
  onReachable?: (reachable: boolean) => void;
  /** This computer's own window, or null while it is closed. */
  getWindow?: () => BrowserWindow | null;
  /** Shared with the windows that show other computers. */
  mic?: MicHolder;
  /** Also answer requests from this computer's own window. */
  onHandle?: ConstructorParameters<typeof HostIpc>[0];
  /** Open files on this computer's screen. */
  openFiles?: (paths: string[]) => void;
  /** Show an alert on this computer's screen. */
  showAlert?: (alert: EngineAlert) => void;
  /** Settings were saved. */
  onSettings?: (patch: Partial<AppSettings>) => void;
}
