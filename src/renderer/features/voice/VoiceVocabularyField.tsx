import { useEffect, useState } from "react";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import type { VoicePreferences } from "../../../shared/voicePreferences";
import type { SettingsFieldsProps } from "../settings/SettingsFieldsProps";

/** Draw from the local file until the first edit. Save and Cancel belong to the Settings dialog. */
export function VoiceVocabularyField({ draft, busy, onChange }: SettingsFieldsProps) {
  const [saved, setSaved] = useState<VoicePreferences | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const current = draft.voicePreferences ?? saved;

  useEffect(() => {
    if (!loading) return;
    let active = true;
    window.birdsong.getVoicePreferences().then(
      (value) => {
        if (!active) return;
        setSaved(value);
        setError(null);
      },
      (err) => { if (active) setError(ipcErrorMessage(err)); },
    ).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loading]);

  return (
    <div className="settings-field">
      <label>
        Vocabulary
        <textarea
          rows={3}
          value={current?.vocabulary.join("\n") ?? ""}
          placeholder={"Kubernetes\nPostgreSQL"}
          spellCheck={false}
          disabled={busy || loading || !current}
          onChange={(e) => current && onChange({ voicePreferences: { ...current, vocabulary: e.target.value.split("\n") } })}
        />
      </label>
      <div className="settings-note">
        Add names and technical terms that voice mishears, one per line. You can save up to 20 entries.
      </div>
      {error && <div className="settings-warning" role="alert">{error}</div>}
      <button
        type="button"
        className="btn"
        disabled={busy || loading}
        onClick={() => {
          onChange({ voicePreferences: null });
          setLoading(true);
        }}
      >
        {draft.voicePreferences ? "Discard edits and reload saved entries" : "Reload saved entries"}
      </button>
    </div>
  );
}
