import type { RefObject } from "react";
import { isBareEscape } from "./isBareEscape";

/**
 * Dismiss an open menu on Escape or a press outside `inside`. `dismiss` hears whether it was Escape, so it can
 * return focus. Returns a function that stops listening, to return from an effect.
 */
export function listenForMenuDismiss(
  inside: readonly RefObject<HTMLElement | null>[],
  dismiss: (byEscape: boolean) => void,
): () => void {
  const onPointerDown = (event: MouseEvent) => {
    if (!inside.some((ref) => ref.current?.contains(event.target as Node))) dismiss(false);
  };
  const onKey = (event: KeyboardEvent) => {
    if (!isBareEscape(event)) return;
    event.preventDefault();
    dismiss(true);
  };
  window.addEventListener("mousedown", onPointerDown);
  window.addEventListener("keydown", onKey);
  return () => {
    window.removeEventListener("mousedown", onPointerDown);
    window.removeEventListener("keydown", onKey);
  };
}
