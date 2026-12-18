import type { KeybindingId } from "../../../shared/keybindings/keybindings";
import { matchesKeybinding } from "./desktopKeybindings";

export type KeyCommand = {
  id: KeybindingId;
  /** When false, the key is left for the focused control. */
  when?: (event: KeyboardEvent) => boolean;
  run: () => void;
};

/** Run the first command whose shortcut was pressed. Holding the keys down runs it once. */
export function runKeyCommand(event: KeyboardEvent, commands: readonly KeyCommand[]): void {
  const command = commands.find(({ id, when }) => matchesKeybinding(event, id) && (!when || when(event)));
  if (!command) return;
  event.preventDefault();
  if (!event.repeat) command.run();
}
