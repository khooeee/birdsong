import { listenerSet } from "../../../shared/listenerSet";

/** Fires with a session id whenever anything saved in its explorer.json changes (tree, tabs, scroll). */
export const explorerChanges = listenerSet<[sessionId: string]>();
