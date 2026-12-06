import { isBareEscape } from "../shortcuts/isBareEscape";
import { sessionListKeepsFocus } from "../sessions/sessionListKeepsFocus";
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import { FindOptionToggles } from "./FindOptionToggles";
import { findFocusMemory } from "./findFocusMemory";
import { findOptions } from "./findOptions";
import { findOptionShortcut } from "./findOptionShortcut";
import { useFindMatches } from "./useFindMatches";
import "./findBar.css";
import "./findHighlights.css";

interface Props {
  query: string;
  onQuery: (q: string) => void;
  rootRefs: Array<RefObject<HTMLElement | null>>;
  /** Changes when an optional root (e.g. right rail) mounts or unmounts. */
  rootsKey?: string | number;
  /** Where find is searching. */
  scope?: "session" | "message" | "turn-details";
  /** Tab this bar belongs to; remembers whether it had focus when the tab was left. */
  focusKey: string;
  /** Mounted by switching back to the tab: take focus only if it had focus when the tab was left. */
  fromTabSwitch: boolean;
  onClose: () => void;
}

const SCOPE_COPY = {
  session: { label: "Find in current session", placeholder: "Find in session…" },
  message: { label: "Find in message", placeholder: "Find in message…" },
  "turn-details": { label: "Find in turn details", placeholder: "Find in turn details…" },
} as const;

export function FindBar({
  query,
  onQuery,
  rootRefs,
  rootsKey = 0,
  scope = "session",
  focusKey,
  fromTabSwitch,
  onClose,
}: Props) {
  const barRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const options = useSyncExternalStore(findOptions.subscribe, findOptions.getSnapshot);
  const { count, index, go } = useFindMatches(rootRefs, query, options, rootsKey);
  const { label, placeholder } = SCOPE_COPY[scope];

  useEffect(() => {
    const previousFocus = document.activeElement;
    const focus = () => {
      inputRef.current?.focus();
      inputRef.current?.select();
    };
    // Mount-only: a tab switch keeps whatever had focus when the tab was left.
    if (!fromTabSwitch || (findFocusMemory.has(focusKey) && !sessionListKeepsFocus(focusKey))) focus();
    window.addEventListener("birdsong:find", focus);
    return () => {
      window.removeEventListener("birdsong:find", focus);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected && !sessionListKeepsFocus()) {
        previousFocus.focus();
      }
    };
  }, []);

  // Layout cleanup runs before the bar leaves the DOM, so focus is still readable.
  useLayoutEffect(() => {
    const bar = barRef.current;
    return () => findFocusMemory.set(focusKey, !!bar?.contains(document.activeElement));
  }, [focusKey]);

  return (
    <div ref={barRef} className="find-bar" role="search" aria-label={label}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (isBareEscape(event)) {
          event.preventDefault();
          event.stopPropagation();
          onClose();
          return;
        }
        const option = findOptionShortcut(event.nativeEvent);
        if (option) {
          event.preventDefault();
          event.stopPropagation();
          if (!event.repeat) findOptions.toggle(option);
        }
      }}>
      <div className="find-field">
        <input
          ref={inputRef}
          value={query}
          aria-label={label}
          placeholder={placeholder}
          spellCheck={false}
          onChange={(event) => onQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              go(event.shiftKey ? -1 : 1);
            }
          }}
        />
        <span className="find-count" role="status" aria-live="polite">
          {query ? count ? `${index + 1} of ${count}` : "0 results" : ""}
        </span>
      </div>
      <FindOptionToggles options={options} />
      <button type="button" className="btn" aria-label="Previous match" data-tooltip="Previous match (Shift+Enter)" disabled={!count} onClick={() => go(-1)}>↑</button>
      <button type="button" className="btn" aria-label="Next match" data-tooltip="Next match (Enter)" disabled={!count} onClick={() => go(1)}>↓</button>
      <button type="button" className="btn" aria-label="Close find" data-tooltip="Close (Escape)" onClick={onClose}>✕</button>
    </div>
  );
}
