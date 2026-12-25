import { useEffect, useLayoutEffect, useRef, type KeyboardEvent } from "react";
import type { FindInSessionsHit } from "../../../shared/findInSessionsHit";
import { Modal } from "../modals/Modal";
import { FindInHistoryResults } from "./FindInHistoryResults";
import { FindTypeButtons } from "./FindTypeButtons";
import { useFindInHistorySearch } from "./useFindInHistorySearch";
import "./findInHistory.css";

interface Props {
  open: boolean;
  onCancel: () => void;
  onSelect: (hit: FindInSessionsHit) => void;
}

export function FindInHistoryModal({ open, onCancel, onSelect }: Props) {
  const search = useFindInHistorySearch(open);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // The query survives closing, so select it on open; typing then replaces it.
  // Runs after Modal's own layout effect calls showModal().
  useLayoutEffect(() => {
    if (open) inputRef.current?.select();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector<HTMLElement>("[data-selected='true']")
      ?.scrollIntoView({ block: "nearest" });
  }, [open, search.selected]);

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === "Escape" && search.searching) {
      event.preventDefault();
      search.stopSearch();
      return;
    }
    if (event.key === "ArrowDown" && !search.searching && search.queryMatchesSearch && search.visibleHits.length) {
      event.preventDefault();
      search.setSelected((index) => Math.min(search.visibleHits.length - 1, index + 1));
      return;
    }
    if (event.key === "ArrowUp" && !search.searching && search.queryMatchesSearch && search.visibleHits.length) {
      event.preventDefault();
      search.setSelected((index) => Math.max(0, index - 1));
      return;
    }
    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      // A type button reached with Tab presses itself.
      if ((event.target as HTMLElement).closest("[data-own-enter]")) return;
      event.preventDefault();
      if (!search.searching && search.queryMatchesSearch && search.visibleHits[search.selected]) {
        onSelect(search.visibleHits[search.selected]);
        return;
      }
      if (search.hiddenTypes.length) {
        search.revealTypes(search.hiddenTypes);
        return;
      }
      search.runSearch();
    }
  };

  if (!open) return null;

  return (
    <Modal className="modal find-sessions-modal" aria-label="Find in History" onClose={onCancel} onKeyDown={onKeyDown}>
      <input
        ref={inputRef}
        value={search.query}
        spellCheck={false}
        placeholder="Search entire session history…"
        aria-label="Find in history"
        onChange={(event) => search.setQuery(event.target.value)}
      />
      <FindTypeButtons search={search} />
      <div ref={listRef} className="find-sessions-results" role="listbox" aria-label="Search results">
        <FindInHistoryResults search={search} onSelect={onSelect} />
      </div>
    </Modal>
  );
}
