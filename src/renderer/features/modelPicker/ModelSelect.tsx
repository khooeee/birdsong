import { useRef, useState } from "react";
import { ChevronIcon } from "../explorer/ChevronIcon";
import { useModalShortcut } from "../shortcuts/useModalShortcut";
import { ModelPopup } from "./ModelPopup";
import type { ModelRow } from "./modelRows";

interface Props {
  label: string;
  rows: ModelRow[];
  value: string;
  /** The current choice as the closed field shows it. */
  valueName: string;
  disabled: boolean;
  onChange: (value: string) => void;
}

/** A dialog's model dropdown. It looks like `ModalSelect` and opens a list with a filter box. */
export function ModelSelect({ label, rows, value, valueName, disabled, onChange }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  // Settings keeps its hidden sections mounted, and Keybindings there records keys.
  const visible = () => button.current?.checkVisibility() ?? false;
  useModalShortcut("chooseModel", () => setOpen(!open && !disabled), visible);
  return (
    <>
      <label>
        {label}
        <span className="modal-select">
          <button
            ref={button}
            type="button"
            aria-haspopup="dialog"
            aria-expanded={open}
            disabled={disabled}
            onClick={() => setOpen(!open)}
            onKeyDown={(event) => {
              // The arrow keys open a native select too.
              if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
              event.preventDefault();
              setOpen(true);
            }}
          >
            {valueName}
          </button>
          <ChevronIcon />
        </span>
      </label>
      {/* Outside the label, which would pass clicks in the popup on to the button. */}
      {open && (
        <ModelPopup source={button} rows={rows} value={value} onPick={onChange} onDismiss={() => setOpen(false)} />
      )}
    </>
  );
}
