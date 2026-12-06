import type { WebContents } from "electron";
import { bindingScope, keybindingIds, type KeybindingOverrides } from "../../shared/keybindings/keybindings";
import { keyChord } from "../../shared/keybindings/keyChord";
import { resolveKeybinding } from "../../shared/keybindings/resolveKeybinding";
import { claimedMenuShortcuts } from "./claimedMenuShortcuts";

const recording = new WeakSet<WebContents>();

export function setKeybindingRecording(contents: WebContents, active: boolean): void {
  if (active) recording.add(contents);
  else recording.delete(contents);
}

/** Give the renderer first use of app shortcuts, including on macOS where menu accelerators register. */
export function installKeybindingDispatch(contents: WebContents, getBindings: () => KeybindingOverrides): void {
  const platform = process.platform === "darwin" ? "mac" : "desktop";
  const ids = keybindingIds.filter((id) => bindingScope(id, platform));
  let previous: KeybindingOverrides | undefined;
  let chords = new Set<string>();
  contents.on("before-input-event", (_event, input) => {
    const bindings = getBindings();
    if (bindings !== previous) {
      previous = bindings;
      chords = new Set(ids.flatMap((id) => resolveKeybinding(id, bindings, platform)));
    }
    const chord = keyChord(input);
    contents.setIgnoreMenuShortcuts(recording.has(contents)
      || (chord !== null && (chords.has(chord) || claimedMenuShortcuts.has(contents, chord))));
  });
  contents.on("did-start-navigation", ({ isMainFrame }) => {
    if (!isMainFrame) return;
    setKeybindingRecording(contents, false);
    claimedMenuShortcuts.set(contents, []);
  });
}
