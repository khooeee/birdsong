import { railPinReveal } from "./railPinReveal";

/** Pin or unpin a session from the desktop UI; the rail then scrolls its moved row into view. */
export function setSessionPinned(id: string, pinned: boolean): void {
  railPinReveal.request(id, pinned);
  void (pinned ? window.birdsong.pinSession(id) : window.birdsong.unpinSession(id));
}
