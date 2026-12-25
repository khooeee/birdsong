import { useEffect, useState } from "react";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import type { SettingsFieldsProps } from "../settings/SettingsFieldsProps";

/** Draw from the local file until the first edit. Save and Cancel belong to the Settings dialog. */
export function VoiceVocabularyField({ draft, busy, onChange }: SettingsFieldsProps) {
  const saved = draft.savedVoicePreferences;
  const [error, setError] = useState<string | null>(null);
  const current = draft.voicePreferences ?? saved;

  useEffect(() => {
    let active = true;
    window.birdsong.getVoicePreferences().then(
      (savedVoicePreferences) => { if (active) onChange({ savedVoicePreferences }); },
      (err) => { if (active) setError(ipcErrorMessage(err)); },
    );
    return () => { active = false; };
  }, [onChange]);

  return (
    <div className="settings-field">
      <label>
        Vocabulary
        <textarea
          rows={3}
          value={current?.vocabulary.join("\n") ?? ""}
          placeholder={"Kubernetes\nPostgreSQL"}
          spellCheck={false}
          disabled={busy || !current}
          onChange={(e) => {
            if (!current) return;
            const text = e.target.value;
            onChange({ voicePreferences: text === saved?.vocabulary.join("\n")
              ? null : { ...current, vocabulary: text.split("\n") } });
          }}
        />
      </label>
      <div className="settings-note">
        Add names and technical terms that voice mishears, one per line. You can save up to 20 entries.
      </div>
      {error && <div className="settings-warning" role="alert">{error}</div>}
    </div>
  );
}
