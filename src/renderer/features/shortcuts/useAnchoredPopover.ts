import { useEffect, useRef, useState, type MouseEvent } from "react";
import { listenForMenuDismiss } from "./listenForMenuDismiss";

/**
 * A menu or popover that opens just below its button. It closes on a second click, Escape, a press outside or a window
 * resize; Escape gives the button focus again. `pos` is null while closed, and otherwise the popover's style.
 */
export function useAnchoredPopover() {
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const open = pos !== null;
  const close = () => setPos(null);

  useEffect(() => {
    if (!open) return;
    const dismiss = () => setPos(null);
    window.addEventListener("resize", dismiss);
    const stopListening = listenForMenuDismiss([buttonRef, popoverRef], (byEscape) => {
      dismiss();
      if (byEscape) buttonRef.current?.focus();
    });
    return () => {
      window.removeEventListener("resize", dismiss);
      stopListening();
    };
  }, [open]);

  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    const { left, bottom } = event.currentTarget.getBoundingClientRect();
    setPos(open ? null : { left, top: bottom + 4 });
  };

  return { pos, open, buttonRef, popoverRef, toggle, close };
}
