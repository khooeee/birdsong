import type { LinkSnoozeRequest } from "./linkSnoozeRequest";

/**
 * DOM events on the app's window that ask a feature to act, and what each carries. Menus, shortcuts and buttons
 * send them with `sendWindowEvent`; features hear them with `listenForWindowEvents`.
 */
export interface WindowEvents {
  "birdsong:choose-effort": undefined;
  "birdsong:choose-model": undefined;
  "birdsong:close-file": undefined;
  "birdsong:close-session": undefined;
  /** Opens the list of other computers, to connect to one. */
  "birdsong:connect-computer": undefined;
  "birdsong:find": undefined;
  "birdsong:find-diff": undefined;
  "birdsong:find-in-file": undefined;
  "birdsong:find-in-files": undefined;
  "birdsong:find-next-in-file": undefined;
  "birdsong:find-previous-in-file": undefined;
  /** Find inside the message that was right-clicked (see pendingFindScope). */
  "birdsong:find-scoped": undefined;
  /** Opens Find in History. */
  "birdsong:find-sessions": undefined;
  "birdsong:focus-filter": undefined;
  "birdsong:focus-prompt": undefined;
  "birdsong:fork-session": undefined;
  "birdsong:go-to-file": undefined;
  "birdsong:home-files": undefined;
  "birdsong:jump-to-bottom": undefined;
  "birdsong:mark-unread": undefined;
  /** A Session, File or View menu click, naming the command it stands for (see useMenuCommands). */
  "birdsong:menu-command": WindowCommand;
  "birdsong:new-file": undefined;
  "birdsong:new-session": undefined;
  "birdsong:next-file": undefined;
  "birdsong:next-session": undefined;
  "birdsong:open-agent-health": undefined;
  "birdsong:open-bookmarks": undefined;
  "birdsong:open-file": undefined;
  "birdsong:open-home": undefined;
  /** Opens Settings, at the named section if there is one. */
  "birdsong:open-settings": string | undefined;
  "birdsong:open-usage": undefined;
  "birdsong:prev-file": undefined;
  "birdsong:prev-session": undefined;
  "birdsong:rename-session": undefined;
  /** New text for the file shown in the editor. */
  "birdsong:replace-file-text": string;
  "birdsong:save-file": undefined;
  "birdsong:save-file-as": undefined;
  "birdsong:select-diff": undefined;
  "birdsong:select-files": undefined;
  "birdsong:select-sessions": undefined;
  "birdsong:session-back": undefined;
  "birdsong:session-forward": undefined;
  "birdsong:snooze-link": LinkSnoozeRequest;
  "birdsong:snooze-session": undefined;
  "birdsong:toggle-explorer": undefined;
  "birdsong:toggle-pin": undefined;
  "birdsong:toggle-word-wrap": undefined;
  "birdsong:turn-details": { turnId: string; eventId: string };
}

export type WindowEventName = keyof WindowEvents;

/** The events that work without a payload, so a menu item or shortcut can send them by name. */
export type WindowCommand = {
  [Name in WindowEventName]: undefined extends WindowEvents[Name] ? Name : never;
}[Exclude<WindowEventName, "birdsong:menu-command">];
