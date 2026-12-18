import type { WindowEventName, WindowEvents } from "../../../shared/windowEvents";

type Detail<Name extends WindowEventName> = undefined extends WindowEvents[Name]
  ? [detail?: WindowEvents[Name]]
  : [detail: WindowEvents[Name]];

/** Ask whichever feature listens for `name` to act. */
export function sendWindowEvent<Name extends WindowEventName>(name: Name, ...[detail]: Detail<Name>): void {
  window.dispatchEvent(new CustomEvent(name, { detail }));
}
