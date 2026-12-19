import type { StartupMark } from "../../../shared/startupMark";

/** Send one renderer launch mark to main, which writes the timing file. */
export function markStartup(mark: StartupMark): void {
  window.birdsong.markStartup(mark);
}
