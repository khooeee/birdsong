import {
  Fragment, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject,
} from "react";
import { isBareEscape } from "../shortcuts/isBareEscape";
import { findChoices } from "./findChoices";
import type { ChoiceKind } from "./choiceKind";
import { choiceLabels } from "./choiceLabels";
import type { ChoiceRow } from "./choiceRows";
import "./choicePopup.css";

interface Props {
  kind: ChoiceKind;
  /** The control it belongs to: the popup sits beside it. */
  source: RefObject<HTMLElement | null>;
  rows: ChoiceRow[];
  value: string;
  onPick: (value: string) => void;
  onDismiss: () => void;
  /** Shown below the list. */
  children?: ReactNode;
}

/**
 * A model, effort or speed list with a filter box, open while mounted. Escape or a click outside dismisses it.
 * Closing it from the keyboard or with a pick returns focus to where it was.
 */
export function ChoicePopup({ kind, source, rows, value, onPick, onDismiss, children }: Props) {
  const listId = useId();
  const labels = choiceLabels[kind];
  const popup = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const activeRow = useRef<HTMLLIElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(() => Math.max(0, rows.findIndex((row) => row.value === value)));
  const found = findChoices(rows, query);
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

  const pick = (row: ChoiceRow) => {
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
    <div ref={popup} popover="auto" className="choice-popup" role="dialog" aria-label={labels.dialog} tabIndex={-1}
      onKeyDown={onKeyDown}
      onToggle={(event) => {
        if (event.newState === "closed") onDismiss();
      }}>
      <input
        ref={input}
        className="choice-popup-filter"
        role="combobox"
        aria-label={labels.filter}
        aria-expanded
        aria-controls={listId}
        aria-activedescendant={active ? `${listId}-${index}` : undefined}
        placeholder={`${labels.filter}…`}
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setIndex(0);
        }}
      />
      {/* Keep focus in the filter box when the list is clicked. */}
      <ul id={listId} role="listbox" aria-label={labels.list} onMouseDown={(event) => event.preventDefault()}>
        {found.map((row, at) => (
          <Fragment key={at}>
            {row.group && row.group !== found[at - 1]?.group && (
              <li className="choice-popup-group" role="presentation">{row.group}</li>
            )}
            <li
              id={`${listId}-${at}`}
              ref={at === index ? activeRow : undefined}
              className={`choice-popup-row${at === index ? " active" : ""}`}
              role="option"
              aria-selected={row.value === value}
              title={row.description ?? row.name}
              onClick={() => pick(row)}
            >
              <span className="choice-popup-check" aria-hidden="true">{row.value === value ? "✓" : ""}</span>
              <span className="choice-popup-name">
                {row.name}
                {/* What a speed costs has to be seen before picking it. */}
                {kind === "speed" && row.description && <span className="choice-popup-cost">{row.description}</span>}
              </span>
            </li>
          </Fragment>
        ))}
      </ul>
      {!found.length && <div className="choice-popup-empty" role="status">{labels.empty}</div>}
      {children}
    </div>
  );
}
