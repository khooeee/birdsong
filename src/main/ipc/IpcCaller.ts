import type { BirdsongEvents } from "../../shared/birdsongEvents";
import type { Confirmation } from "../../shared/confirmation";
import type { SessionView } from "../sessions/SessionView";

/** The window that made a request: this computer's own, or one on another computer connected to it. */
export interface IpcCaller {
  /** On another computer. */
  readonly remote: boolean;
  /** Which session it shows. */
  readonly view: SessionView;
  /** Aborts when the window closes or loses its connection. */
  readonly closed: AbortSignal;
  /** Send an event to this window only. */
  send<K extends keyof BirdsongEvents>(channel: K, payload: BirdsongEvents[K]): void;
  /** Ask its user before going ahead; false when they decline or the window is gone. */
  confirm(question: Confirmation): Promise<boolean>;
}
