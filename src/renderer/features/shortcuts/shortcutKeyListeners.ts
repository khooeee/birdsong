import { isBareEscape } from "./isBareEscape";

type ShortcutKeyListener = (event: KeyboardEvent) => void;
const escapeListeners = new Set<ShortcutKeyListener>();

/** Defer bare Escape so the focused control and dismissible UI can use it first. */
export function listenForShortcutKey(listener: ShortcutKeyListener, capture = false): () => void {
  const onKey = (event: KeyboardEvent) => {
    if (!isBareEscape(event)) listener(event);
  };
  escapeListeners.add(listener);
  window.addEventListener("keydown", onKey, capture);
  return () => {
    escapeListeners.delete(listener);
    window.removeEventListener("keydown", onKey, capture);
  };
}

export function dispatchEscapeShortcuts(event: KeyboardEvent): void {
  for (const listener of escapeListeners) {
    if (event.defaultPrevented) break;
    listener(event);
  }
}
