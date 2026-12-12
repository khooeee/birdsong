import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ChevronIcon } from "../explorer/ChevronIcon";
import { InworldOptionRow } from "./InworldOptionRow";
import "./voicePicker.css";

type Option = { id: string; name: string; traits?: string; description?: string };
type Props<T> = {
  items: T[];
  optionsFor: (items: T[], query: string) => Option[];
  label: string;
  settingsSearch?: string;
  placeholder: string;
  value: string;
  displayName?: string;
  disabled: boolean;
  onChange: (id: string) => void;
  children?: ReactNode;
};

/** Keep the search separate from the selected ID. Without a catalog, edit the ID directly. */
export function InworldPicker<T>(props: Props<T>) {
  const { items, optionsFor, label, placeholder, value, displayName, disabled, onChange } = props;
  const inputId = useId();
  const listId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  // If the catalog arrives while someone is typing an ID, finish that edit before enabling search.
  const [mode, setMode] = useState<"closed" | "manual" | "search">("closed");
  const listed = items.length > 0 && mode !== "manual";
  const open = mode === "search";
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const results = useMemo(() => optionsFor(items, query), [items, query, optionsFor]);
  const index = Math.min(active, results.length - 1);

  const close = () => {
    setMode("closed");
    setQuery("");
  };
  const pick = (at: number) => {
    const option = results[at];
    if (!option) return;
    onChange(option.id);
    close();
  };
  // A stable callback lets unchanged rows skip renders while typing.
  const pickRef = useRef(pick);
  pickRef.current = pick;
  const onPick = useCallback((at: number) => pickRef.current(at), []);

  // Open on the current selection with the full list visible.
  const openList = () => {
    if (open || !listed) return;
    setMode("search");
    setActive(Math.max(0, results.findIndex((option) => option.id === value)));
  };

  useEffect(() => {
    if (open) listRef.current?.querySelector("[aria-selected='true']")?.scrollIntoView({ block: "nearest" });
  }, [open, index, results]);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!listed || event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) return openList();
      const count = results.length;
      if (count) setActive((index + (event.key === "ArrowDown" ? 1 : -1) + count) % count);
    } else if (event.key === "Escape" && open) {
      // Keep Settings open when dismissing the list.
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === "Enter" && open) {
      event.preventDefault();
      pick(index);
    }
  };

  const edit = (text: string) => {
    setQuery(text);
    if (listed) {
      setMode("search");
      setActive(0);
    } else {
      setMode("manual");
      onChange(text);
    }
  };

  const selected = displayName ?? value;
  return (
    <div className="voice-field">
      <label htmlFor={inputId} data-settings-search={props.settingsSearch}>{label}</label>
      <div className="voice-field-row">
        <div className="voice-picker">
          <div className="modal-select">
            <input
              id={inputId}
              value={mode === "closed" ? selected : query}
              placeholder={open && selected ? selected : placeholder}
              disabled={disabled}
              spellCheck={false}
              autoComplete="off"
              role={listed ? "combobox" : undefined}
              aria-expanded={listed ? open : undefined}
              aria-autocomplete={listed ? "list" : undefined}
              aria-controls={open ? listId : undefined}
              aria-activedescendant={open && index >= 0 ? `${listId}-${index}` : undefined}
              onFocus={openList}
              onClick={openList}
              onBlur={close}
              onChange={(e) => edit(e.target.value)}
              onKeyDown={onKeyDown}
            />
            {listed && <ChevronIcon />}
          </div>
          {open && (
            <div
              ref={listRef}
              id={listId}
              className="voice-picker-list"
              role="listbox"
              aria-label={label}
              // Keep focus in the search box while scrolling or choosing an option.
              onMouseDown={(event) => event.preventDefault()}
            >
              {results.length === 0 && <div className="voice-picker-empty" role="status">No matches.</div>}
              {results.map((option, at) => (
                <InworldOptionRow
                  key={option.id}
                  id={`${listId}-${at}`}
                  index={at}
                  name={option.name}
                  traits={option.traits}
                  description={option.description}
                  active={at === index}
                  chosen={option.id === value}
                  onPick={onPick}
                />
              ))}
            </div>
          )}
        </div>
        {props.children}
      </div>
    </div>
  );
}
