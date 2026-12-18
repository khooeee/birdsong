import type { KeybindingId } from "../../../shared/keybindings/keybindings";
import type { WindowCommand } from "../../../shared/windowEvents";
import { matchesKeybinding } from "../shortcuts/desktopKeybindings";

const commands = [
  { id: "openFile", event: "birdsong:open-file" },
  { id: "saveFile", event: "birdsong:save-file" },
  { id: "find", event: "birdsong:find-in-file" },
  { id: "closeFile", event: "birdsong:close-file" },
  { id: "goToFile", event: "birdsong:go-to-file" },
  { id: "newFile", event: "birdsong:new-file" },
  { id: "findInFiles", event: "birdsong:find-in-files" },
  { id: "nextFile", event: "birdsong:next-file", repeats: true },
  { id: "previousFile", event: "birdsong:prev-file", repeats: true },
  { id: "findNext", event: "birdsong:find-next-in-file", repeats: true },
  { id: "findPrevious", event: "birdsong:find-previous-in-file", repeats: true },
  { id: "wordWrap", event: "birdsong:toggle-word-wrap" },
] satisfies Array<{ id: KeybindingId; event: WindowCommand; repeats?: boolean }>;

/** Resolve file shortcuts before editor and session handlers receive the key. */
export function fileShortcutCommand(event: KeyboardEvent) {
  return commands.find(({ id }) => matchesKeybinding(event, id));
}
