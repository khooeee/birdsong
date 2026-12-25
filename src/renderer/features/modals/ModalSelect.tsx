import type { ComponentPropsWithoutRef } from "react";
import { ChevronIcon } from "../explorer/ChevronIcon";

/** The app's dropdown, in dialogs and popups. Use it instead of a bare `<select>`, so every arrow lines up. */
export function ModalSelect(props: ComponentPropsWithoutRef<"select">) {
  return (
    <span className="modal-select">
      <select {...props} />
      <ChevronIcon />
    </span>
  );
}
