import type { Session } from "../../../shared/session";

/** Open rail context menu: which session it belongs to, where it was opened, and whether Option was held. */
export type MenuState = { session: Session; x: number; y: number; altKey: boolean };
