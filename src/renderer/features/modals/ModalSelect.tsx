import type { ComponentPropsWithoutRef } from "react";
import { ChevronIcon } from "../explorer/ChevronIcon";

export function ModalSelect(props: ComponentPropsWithoutRef<"select">) {
  return (
    <span className="modal-select">
      <select {...props} />
      <ChevronIcon />
    </span>
  );
}
