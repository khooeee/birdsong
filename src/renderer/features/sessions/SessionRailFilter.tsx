import { isBareEscape } from "../shortcuts/isBareEscape";
import { useEffect, type KeyboardEventHandler, type RefObject } from "react";
import type { SessionFilter } from "../../../shared/tabNav/SessionFilter";
import { TagFilterMenu } from "./TagFilterMenu";
import { UnreadOnlyToggle } from "./UnreadOnlyToggle";
import "./sessionRailFilter.css";
import { listenForWindowEvents } from "../shortcuts/listenForWindowEvents";

/** Filter sessions by title, by the `tags` in use, and to unread ones. Cmd/Ctrl+P focuses the field and selects its text. */
export function SessionRailFilter({
  inputRef,
  value,
  tags,
  onChange,
  onKeyDown,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  value: SessionFilter;
  tags: string[];
  onChange: (value: SessionFilter) => void;
  onKeyDown: KeyboardEventHandler<HTMLInputElement>;
}) {
  useEffect(() => {
    const focus = () => {
      inputRef.current?.focus();
      inputRef.current?.select();
    };
    return listenForWindowEvents({ "birdsong:focus-filter": focus });
  }, [inputRef]);

  const { query } = value;
  const setQuery = (next: string) => onChange({ ...value, query: next });

  return (
    <div className="rail-filter">
      <input
        ref={inputRef}
        type="text"
        value={query}
        placeholder="Filter sessions"
        aria-label="Filter sessions"
        spellCheck={false}
        autoComplete="off"
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (isBareEscape(event) && query) {
            event.preventDefault();
            event.stopPropagation();
            setQuery("");
          } else if (event.key !== "Escape") {
            // App shortcuts such as Cmd+N still bubble to the window; their handlers skip keys a text field needs.
            onKeyDown(event);
          }
        }}
      />
      {query ? (
        <button
          type="button"
          className="rail-filter-clear"
          aria-label="Clear filter"
          data-tooltip="Clear"
          onClick={() => {
            setQuery("");
            inputRef.current?.focus();
          }}
        >
          ✕
        </button>
      ) : null}
      {tags.length > 0 && (
        <TagFilterMenu tags={tags} selected={value.tags} onChange={(selected) => onChange({ ...value, tags: selected })} />
      )}
      <UnreadOnlyToggle on={value.unreadOnly} onToggle={() => onChange({ ...value, unreadOnly: !value.unreadOnly })} />
    </div>
  );
}
