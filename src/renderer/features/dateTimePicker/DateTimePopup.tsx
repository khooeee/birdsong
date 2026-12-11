import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from "react";
import { DateTimePicker } from "./DateTimePicker";

/** Opens the date and time picker over the page while mounted. Escape or a click outside dismisses it. */
export function DateTimePopup({ onDismiss, ...picker }: ComponentPropsWithoutRef<typeof DateTimePicker> & {
  onDismiss: () => void;
}) {
  const popup = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    popup.current?.showPopover();
    const selected = popup.current?.querySelectorAll<HTMLElement>('[aria-pressed="true"]') ?? [];
    for (const button of selected) button.scrollIntoView({ block: "center" });
    const first = selected[0] ?? popup.current?.querySelector<HTMLElement>("button");
    first?.focus({ preventScroll: true });
  }, []);

  return (
    <div ref={popup} popover="auto" className="date-time-popup" role="dialog" aria-label="Choose date and time"
      onToggle={(event) => {
        if (event.newState === "closed") onDismiss();
      }}>
      <DateTimePicker {...picker} />
    </div>
  );
}
