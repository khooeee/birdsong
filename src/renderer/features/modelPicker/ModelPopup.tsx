import {
  Fragment, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject,
} from "react";
import { isBareEscape } from "../shortcuts/isBareEscape";
import { findModels } from "./findModels";
import type { ModelRow } from "./modelRows";
import "./modelPopup.css";

interface Props {
  /** The control it belongs to: the popup sits beside it. */
  source: RefObject<HTMLElement | null>;
  rows: ModelRow[];
  value: string;
  onPick: (value: string) => void;
  onDismiss: () => void;
  /** Shown below the list. */
  children?: ReactNode;
}

/**
 * A model list with a filter box, open while mounted. Escape or a click outside dismisses it.
 * Closing it from the keyboard or with a pick returns focus to where it was.
 */
export function ModelPopup({ source, rows, value, onPick, onDismiss, children }: Props) {
  const listId = useId();
  const popup = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const activeRow = useRef<HTMLLIElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(() => Math.max(0, rows.findIndex((row) => row.value === value)));
  const found = findModels(rows, query);
  const active = found[index];

  useLayoutEffect(() => {
    const element = popup.current;
    if (!element) return;
    element.showPopover({ source: source.current ?? undefined });
    // Keep the full list's height, so the filter box stays still while typing shortens the list.
    element.style.height = `${element.getBoundingClientRect().height}px`;
    input.current?.focus();
    // Removing an open popup would drop focus. Hiding it first gives focus back.
    return () => element.hidePopover();
  }, [source]);

  useLayoutEffect(() => {
    activeRow.current?.scrollIntoView({ block: "nearest" });
  }, [index, query]);

  const pick = (row: ModelRow) => {
    popup.current?.hidePopover();
    if (row.value !== value) onPick(row.value);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (isBareEscape(event)) {
      event.preventDefault();
      // Close only the popup: Escape also cancels dialogs and stops the agent.
      event.stopPropagation();
      popup.current?.hidePopover();
    } else if (event.target !== input.current) {
      return;
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      if (found.length) setIndex((index + step + found.length) % found.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (active && !event.repeat) pick(active);
    }
  };

  return (
    <div ref={popup} popover="auto" className="model-popup" role="dialog" aria-label="Choose a model" tabIndex={-1}
      onKeyDown={onKeyDown}
      onToggle={(event) => {
        if (event.newState === "closed") onDismiss();
      }}>
      <input
        ref={input}
        className="model-popup-filter"
        role="combobox"
        aria-label="Filter models"
        aria-expanded
        aria-controls={listId}
        aria-activedescendant={active ? `${listId}-${index}` : undefined}
        placeholder="Filter models…"
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setIndex(0);
        }}
      />
      {/* Keep focus in the filter box when the list is clicked. */}
      <ul id={listId} role="listbox" aria-label="Models" onMouseDown={(event) => event.preventDefault()}>
        {found.map((row, at) => (
          <Fragment key={at}>
            {row.group && row.group !== found[at - 1]?.group && (
              <li className="model-popup-group" role="presentation">{row.group}</li>
            )}
            <li
              id={`${listId}-${at}`}
              ref={at === index ? activeRow : undefined}
              className={`model-popup-row${at === index ? " active" : ""}`}
              role="option"
              aria-selected={row.value === value}
              title={row.description ?? row.name}
              onClick={() => pick(row)}
            >
              <span className="model-popup-check" aria-hidden="true">{row.value === value ? "✓" : ""}</span>
              <span className="model-popup-name">{row.name}</span>
            </li>
          </Fragment>
        ))}
      </ul>
      {!found.length && <div className="model-popup-empty" role="status">No matching models</div>}
      {children}
    </div>
  );
}
