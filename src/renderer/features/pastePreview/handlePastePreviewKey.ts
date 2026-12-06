import type { KeyboardEvent } from "react";
import { ANNOTATION_TOOLS, type AnnotationTool } from "./annotationTools";

interface Actions {
  attach: () => void;
  undo: () => void;
  redo: () => void;
  pickTool: (tool: AnnotationTool) => void;
  step: (delta: number) => void;
}

/**
 * Paste preview keys: Enter attaches, Cmd/Ctrl+Z undoes (with Shift, or Ctrl+Y, redoes),
 * ←/→ switch images, and a tool's letter picks it. Typing in the text field is left alone.
 */
export function handlePastePreviewKey(event: KeyboardEvent<HTMLElement>, actions: Actions): void {
  if (event.defaultPrevented || event.nativeEvent.isComposing) return;
  const target = event.target as HTMLElement;
  if (target.closest("input, textarea")) return;
  const mod = event.metaKey || event.ctrlKey;
  const key = event.key.toLowerCase();

  if (event.key === "Enter" && !mod && !event.altKey && !event.shiftKey) {
    if (target.closest("[data-native-enter]")) return;
    event.preventDefault();
    actions.attach();
  } else if (mod && !event.altKey && (key === "z" || key === "y")) {
    event.preventDefault();
    if (key === "y" || event.shiftKey) actions.redo();
    else actions.undo();
  } else if (mod || event.altKey) {
    return;
  } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    actions.step(event.key === "ArrowLeft" ? -1 : 1);
  } else {
    const tool = event.shiftKey ? undefined : ANNOTATION_TOOLS.find((entry) => entry.key === key);
    if (!tool) return;
    event.preventDefault();
    actions.pickTool(tool.id);
  }
}
