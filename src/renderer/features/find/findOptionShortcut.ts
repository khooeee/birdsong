import { matchesKeybinding } from "../shortcuts/desktopKeybindings";
import type { FindOptions } from "./findOptions";

export function findOptionShortcut(event: KeyboardEvent): keyof FindOptions | null {
  if (matchesKeybinding(event, "matchCase")) return "matchCase";
  if (matchesKeybinding(event, "wholeWord")) return "wholeWord";
  return null;
}
