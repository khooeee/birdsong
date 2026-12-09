import { isBareEscape } from "../shortcuts/isBareEscape";
import { useEffect, type KeyboardEventHandler, type RefObject } from "react";
import "./sessionRailFilter.css";

/** Filter sessions by title. Cmd/Ctrl+P focuses the field and selects its text. */
export function SessionRailFilter({
  inputRef,
  value,
  onChange,
  onKeyDown,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
  onKeyDown: KeyboardEventHandler<HTMLInputElement>;
}) {
  useEffect(() => {
    const focus = () => {
      inputRef.current?.focus();
      inputRef.current?.select();
    };
    window.addEventListener("birdsong:focus-filter", focus);
    return () => window.removeEventListener("birdsong:focus-filter", focus);
  }, [inputRef]);

  return (
    <div className="rail-filter">
      <input
        ref={inputRef}
        type="text"
        value={value}
        placeholder="Filter sessions"
        aria-label="Filter sessions"
        spellCheck={false}
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (isBareEscape(event) && value) {
            event.preventDefault();
            event.stopPropagation();
            onChange("");
          } else if (event.key !== "Escape") {
            // App shortcuts such as Cmd+N still bubble to the window; their handlers skip keys a text field needs.
            onKeyDown(event);
          }
        }}
      />
      {value ? (
        <button
          type="button"
          className="rail-filter-clear"
          aria-label="Clear filter"
          data-tooltip="Clear"
          onClick={() => {
            onChange("");
            inputRef.current?.focus();
          }}
        >
          ✕
        </button>
      ) : null}
    </div>
  );
}
