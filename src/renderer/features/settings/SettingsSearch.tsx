import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { boldQueryMatches } from "../find/boldQueryMatches";
import { isBareEscape } from "../shortcuts/isBareEscape";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { findSettingsMatches } from "./findSettingsMatches";
import type { SettingsSearchResult } from "./SettingsSearchResult";
import type { SettingsSection } from "./SettingsSection";
import "./settingsSearch.css";

const label = "Search Settings";

export function SettingsSearch({ bodyRef, titleId, section, busy, onSearch, onPick }: {
  bodyRef: RefObject<HTMLDivElement | null>;
  titleId: string;
  section: SettingsSection;
  busy: boolean;
  onSearch: (searching: boolean) => void;
  onPick: (result: SettingsSearchResult) => void;
}) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SettingsSearchResult[]>([]);
  const [selected, setSelected] = useState(0);
  const term = query.trim().replace(/\s+/g, " ");
  const index = Math.min(selected, results.length - 1);
  const hint = useKeybindingHints()("find", label);

  useLayoutEffect(() => {
    const onFind = (event: Event) => {
      const input = inputRef.current;
      const dialog = input?.closest("dialog");
      const focusedDialog = document.activeElement?.closest("dialog");
      if (!input || !dialog?.open || (focusedDialog && focusedDialog !== dialog)) return;
      event.stopImmediatePropagation();
      if (input.disabled) return;
      input.focus();
      input.select();
    };
    // Settings handles the Edit menu's Find command before the views behind it.
    window.addEventListener("birdsong:find", onFind, true);
    return () => window.removeEventListener("birdsong:find", onFind, true);
  }, []);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!term || !body) return;
    const refresh = () => setResults(findSettingsMatches(body, titleId, term));
    refresh();
    const observer = new MutationObserver(refresh);
    observer.observe(body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["hidden", "aria-hidden"] });
    return () => observer.disconnect();
  }, [bodyRef, term, titleId]);

  useLayoutEffect(() => {
    listRef.current?.querySelector("[aria-selected='true']")?.scrollIntoView({ block: "nearest" });
  }, [index, results]);

  const updateQuery = (value: string) => {
    setQuery(value);
    setSelected(0);
    const searching = !!value.trim();
    if (!searching) setResults([]);
    onSearch(searching);
  };

  const pick = (result: SettingsSearchResult) => {
    updateQuery("");
    onPick(result);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (isBareEscape(event)) {
      event.preventDefault();
      updateQuery("");
      const previous = previousFocus.current;
      if (previous?.isConnected && !previous.closest("[hidden]")) previous.focus();
      if (document.activeElement === event.currentTarget) document.getElementById(`${titleId}-${section}`)?.focus();
      return;
    }
    if (!term) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const count = results.length;
      const step = event.key === "ArrowDown" ? 1 : -1;
      if (count) setSelected((index + step + count) % count);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (!event.repeat && results[index]) pick(results[index]);
    }
  };

  return (
    <div className="settings-search" role="search" aria-label={label}>
      <input
        ref={inputRef}
        role="combobox"
        aria-label={label}
        aria-autocomplete="list"
        aria-expanded={!!term}
        aria-controls={term ? listId : undefined}
        aria-activedescendant={term && index >= 0 ? `${listId}-${index}` : undefined}
        aria-keyshortcuts={hint.keys}
        title={hint.tooltip}
        placeholder={label}
        autoComplete="off"
        spellCheck={false}
        value={query}
        disabled={busy}
        onFocus={(event) => {
          const previous = event.relatedTarget;
          previousFocus.current = previous instanceof HTMLElement &&
            previous.closest("dialog") === event.currentTarget.closest("dialog") ? previous : null;
        }}
        onBlur={() => updateQuery("")}
        onChange={(event) => updateQuery(event.target.value)}
        onKeyDown={onKeyDown}
      />
      {!!term && (
        <div className="settings-search-popup">
          <div ref={listRef} id={listId} role="listbox" aria-label="Settings results" className="settings-search-results">
            {results.map((result, at) => (
              <div
                key={at}
                id={`${listId}-${at}`}
                role="option"
                aria-selected={at === index}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pick(result)}
              >
                <span>{boldQueryMatches(result.text, term)}</span>
                {result.text !== result.sectionLabel && <small>{result.sectionLabel}</small>}
              </div>
            ))}
          </div>
          {results.length === 0 && <p className="settings-note" role="status">No matching settings.</p>}
        </div>
      )}
    </div>
  );
}
