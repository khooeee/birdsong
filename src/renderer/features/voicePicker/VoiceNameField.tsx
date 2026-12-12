import { useEffect, useId, useState } from "react";
import { findVoice } from "./findVoice";
import { useInworldCatalog } from "./useInworldCatalog";
import { useVoiceSample } from "./useVoiceSample";
import { VoiceBrowser } from "./VoiceBrowser";
import { VoiceSampleButton } from "./VoiceSampleButton";
import { voiceTraits } from "./voiceTraits";
import "./voicePicker.css";

type Props = {
  value: string;
  hasKey: boolean;
  busy: boolean;
  onChange: (voiceId: string) => void;
};

export function VoiceNameField({ value, hasKey, busy, onChange }: Props) {
  const { items: voices, loading, error, refresh } = useInworldCatalog(hasKey, window.birdsong.listVoices);
  const [browsing, setBrowsing] = useState(false);
  const [manual, setManual] = useState(false);
  const inputId = useId();
  const { sample, error: sampleError, toggle, stop } = useVoiceSample();
  const chosen = findVoice(voices, value);
  const listed = voices.length > 0;
  const voiceId = chosen?.voiceId ?? value;
  useEffect(() => stop(), [voiceId, browsing, stop]);

  let status: string | null = null;
  if (!hasKey) status = "Save your Inworld API key to choose from its voices.";
  else if (loading && !listed) status = "Loading voices…";
  else if (error) status = `Could not load voices: ${error}`;
  else if (listed && value.trim() && !chosen) status = `“${value}” is not one of your Inworld voices.`;

  return (
    <div className="settings-field">
      <label htmlFor={inputId}>Voice</label>
      <div className="voice-summary">
        <VoiceSampleButton voiceId={voiceId} name={chosen?.displayName ?? value} phase={sample?.phase}
          disabled={busy || !hasKey} onToggle={toggle} />
        {chosen && !manual ? (
          <div className="voice-summary-name">
            <strong title={voiceId}>{chosen.displayName}</strong>
            <span className="settings-note">{voiceTraits(chosen)}</span>
          </div>
        ) : (
          <input id={inputId} value={value} placeholder="Voice ID, e.g. Rupert" disabled={busy}
            autoFocus={manual} autoComplete="off" spellCheck={false}
            onChange={(event) => {
              setManual(true);
              onChange(event.target.value);
            }} />
        )}
        {listed && (
          <button id={chosen && !manual ? inputId : undefined} type="button" className="btn" disabled={busy}
            aria-label="Browse voices" aria-haspopup="dialog" onClick={() => setBrowsing(true)}>Browse voices</button>
        )}
      </div>
      {chosen?.description && <div className="settings-note">{chosen.description}</div>}
      {status && <div className={error ? "settings-warning" : "settings-note"}>{status}</div>}
      {sampleError && <div className="settings-warning" role="alert">{sampleError}</div>}
      <div className="settings-note">
        Saving switches the voice at once, even mid-call on the iPhone.{" "}
        <a href="https://platform.inworld.ai/voice-library" target="_blank" rel="noopener noreferrer">
          Inworld voice library
        </a>
        {hasKey && (
          <>
            {" · "}
            <button type="button" className="link-button" disabled={busy || loading} onClick={refresh}>
              {loading && listed ? "Refreshing…" : "Refresh list"}
            </button>
          </>
        )}
        {chosen && !manual && (
          <>
            {" · "}
            <button type="button" className="link-button" disabled={busy} onClick={() => setManual(true)}>
              Enter voice ID
            </button>
          </>
        )}
      </div>
      {browsing && (
        <VoiceBrowser voices={voices} value={voiceId} onClose={() => setBrowsing(false)}
          onSelect={(id) => {
            setManual(false);
            onChange(id);
          }} />
      )}
    </div>
  );
}
