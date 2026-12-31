import { useRef, useState } from "react";
import { ChevronIcon } from "../explorer/ChevronIcon";
import { useModalShortcut } from "../shortcuts/useModalShortcut";
import { ChoicePopup } from "./ChoicePopup";
import type { ChoiceKind } from "./choiceKind";
import type { ChoiceRow } from "./choiceRows";

interface Props {
  kind: ChoiceKind;
  label: string;
  rows: ChoiceRow[];
  value: string;
  /** The current choice as the closed field shows it. */
  valueName: string;
  disabled: boolean;
  onChange: (value: string) => void;
}

/** A dialog's model, effort or speed dropdown. It looks like `ModalSelect` and opens a list with a filter box. */
export function ChoiceSelect({ kind, label, rows, value, valueName, disabled, onChange }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  // Settings keeps its hidden sections mounted, and Keybindings there records keys.
  // Speed has no shortcut.
  const available = () => kind !== "speed" && (button.current?.checkVisibility() ?? false);
  useModalShortcut(kind === "model" ? "chooseModel" : "chooseEffort", () => setOpen(!open && !disabled), available);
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
        <ChoicePopup kind={kind} source={button} rows={rows} value={value} onPick={onChange} onDismiss={() => setOpen(false)} />
      )}
    </>
  );
}
