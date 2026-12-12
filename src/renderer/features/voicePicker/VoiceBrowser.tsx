import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { InworldVoice } from "../../../shared/inworldVoice";
import { LineIcon } from "../icons/LineIcon";
import { Modal } from "../modals/Modal";
import { useVoiceSample } from "./useVoiceSample";
import { VoiceBrowserRow } from "./VoiceBrowserRow";
import { VoiceFilterBar } from "./VoiceFilterBar";
import { voiceOptions, type VoiceFilters } from "./voiceOptions";
import "./voiceBrowser.css";

type Props = {
  voices: InworldVoice[];
  value: string;
  onSelect: (voiceId: string) => void;
  onClose: () => void;
};

/** Keep the highlighted voice local until Select voice or Enter. Only saving Settings changes a call. */
export function VoiceBrowser({ voices, value, onSelect, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<VoiceFilters>({});
  const [highlight, setHighlight] = useState(value);
  const { sample, error, toggle, stop } = useVoiceSample();
  const catalog = useMemo(() => voiceOptions(voices), [voices]);
  const results = useMemo(() => catalog.search(query, filters), [catalog, query, filters]);
  const index = Math.max(0, results.findIndex((voice) => voice.voiceId === highlight));
  const active = results[index];
  const filtered = !!query || Object.values(filters).some((items) => items.length > 0);

  useLayoutEffect(() => {
    list.current?.children[index]?.scrollIntoView({ block: "nearest" });
  }, [index, results]);

  useEffect(() => {
    if (sample && !results.some((voice) => voice.voiceId === sample.voiceId)) stop();
  }, [results, sample, stop]);

  const toggleFilter = useCallback((name: keyof VoiceFilters, value: string) => {
    setFilters((previous) => {
      const group = previous[name] ?? [];
      const next = group.includes(value) ? group.filter((item) => item !== value) : [...group, value];
      return { ...previous, [name]: next };
    });
  }, []);

  const clear = () => {
    setFilters({});
    setQuery("");
    setHighlight(active?.voiceId ?? value);
    input.current?.focus();
  };

  const select = () => {
    if (!active) return;
    onSelect(active.voiceId);
    dialog.current?.close();
  };

  const navigate = (event: KeyboardEvent) => {
    if (!active || event.nativeEvent.isComposing) return;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = (index + step + results.length) % results.length;
      setHighlight(results[next].voiceId);
      if (event.currentTarget === list.current) {
        list.current.children[next].querySelector<HTMLButtonElement>(".voice-choice")?.focus();
      }
    } else if (event.key === "Enter" && (event.target === input.current ||
      (event.target instanceof Element && event.target.matches(".voice-choice")))) {
      event.preventDefault();
      if (!event.repeat) select();
    }
  };

  return (
    <Modal ref={dialog} className="modal voice-browser" initialFocusRef={input} aria-labelledby={`${listId}-title`} onClose={onClose}>
      <header>
        <h2 id={`${listId}-title`}>Choose a voice</h2>
        <button type="button" className="voice-browser-close" aria-label="Close" onClick={() => dialog.current?.close()}>
          <LineIcon size={16}><path d="m6 6 12 12M18 6 6 18" /></LineIcon>
        </button>
      </header>
      <input
        ref={input}
        role="combobox"
        aria-label="Search voices"
        aria-expanded
        aria-haspopup="grid"
        aria-controls={listId}
        aria-activedescendant={active ? `${listId}-${index}` : undefined}
        placeholder="Search by name, accent, or personality…"
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setHighlight("");
        }}
        onKeyDown={navigate}
      />
      <VoiceFilterBar groups={catalog.groups} filters={filters} onToggle={toggleFilter} />
      <div className="voice-count">
        <span role="status">{results.length} {results.length === 1 ? "voice" : "voices"}</span>
        {filtered && <button type="button" className="link-button" onClick={clear}>Clear all</button>}
      </div>
      <div className="voice-results" id={listId} ref={list} role="grid" aria-label="Voices" onKeyDown={navigate}>
        {results.map((voice, at) => (
          <VoiceBrowserRow key={voice.voiceId} id={`${listId}-${at}`} voice={voice} active={at === index}
            phase={sample?.voiceId === voice.voiceId ? sample.phase : undefined} tags={filters.Tags}
            onPreview={toggle} onChoose={setHighlight} onTag={toggleFilter} />
        ))}
      </div>
      {!active && <div className="empty">No matching voices. Try another search or clear the filters.</div>}
      {error && <div className="settings-warning" role="alert">{error}</div>}
      <footer>
        <strong>{active?.displayName}</strong>
        <button type="button" className="btn" onClick={() => dialog.current?.close()}>Cancel</button>
        <button type="button" className="btn primary" disabled={!active} onClick={select}>Select voice</button>
      </footer>
    </Modal>
  );
}
