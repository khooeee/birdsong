import type { Session } from "../../../shared/session";

type Request = { id: string; pinned: boolean };

let pending: Request | null = null;

/** The session the user just pinned or unpinned, waiting for its row to move in the rail. */
export const railPinReveal = {
  request(id: string, pinned: boolean): void {
    pending = { id, pinned };
  },

  /** The pending id once the rail lists show the move, cleared so it is revealed only once. */
  takeMoved(pinnedList: Session[], unpinnedList: Session[]): string | null {
    if (!pending) return null;
    const list = pending.pinned ? pinnedList : unpinnedList;
    if (!list.some((session) => session.id === pending?.id)) return null;
    const { id } = pending;
    pending = null;
    return id;
  },
};
