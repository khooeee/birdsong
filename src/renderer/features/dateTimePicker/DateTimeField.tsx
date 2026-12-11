import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { CalendarIcon } from "../settings/CalendarIcon";
import { DateTimePopup } from "./DateTimePopup";
import "./dateTimeField.css";
import "./dateTimePicker.css";

/**
 * A `datetime-local` input with Birdsong's own picker. Chromium's picker sends no event when the user clicks the value
 * already selected, so it can't close on that click. `actions` sit beside the label.
 */
export function DateTimeField({ label, actions, value, onChange, disabled, pickerOpen, onPickerOpenChange }: {
  label: string;
  actions?: ReactNode;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  pickerOpen: boolean;
  onPickerOpenChange: (open: boolean) => void;
}) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);

  // Chromium's own keys for opening its picker.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== " " && event.key !== "F4" && !(event.key === "ArrowDown" && event.altKey)) return;
    event.preventDefault();
    onPickerOpenChange(true);
  };

  return (
    <div className="date-time-field">
      <div className="date-time-label">
        <label htmlFor={inputId}>{label}</label>
        {actions}
      </div>
      <div className="date-time-control">
        <input ref={input} id={inputId} type="datetime-local" required value={value} disabled={disabled}
          onChange={(event) => onChange(event.target.value)} onKeyDown={onKeyDown} />
        <button type="button" aria-label="Choose date and time" aria-haspopup="dialog" aria-expanded={pickerOpen}
          disabled={disabled} onClick={() => onPickerOpenChange(!pickerOpen)}>
          <CalendarIcon />
        </button>
      </div>
      {pickerOpen && (
        <DateTimePopup value={value} onChange={onChange} onDismiss={() => onPickerOpenChange(false)}
          onDone={() => {
            onPickerOpenChange(false);
            input.current?.focus();
          }} />
      )}
    </div>
  );
}
