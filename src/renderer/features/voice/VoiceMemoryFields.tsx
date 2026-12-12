import { useEffect, useState } from "react";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import type { VoicePreferences } from "../../../shared/voicePreferences";
import type { SettingsFieldsProps } from "../settings/SettingsFieldsProps";

/** Draw from the local file until the first edit. Save and Cancel belong to the Settings dialog. */
export function VoiceMemoryFields({ draft, busy, onChange }: SettingsFieldsProps) {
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

  function edit(key: "memories" | "vocabulary", text: string) {
    if (current) onChange({ voicePreferences: { ...current, [key]: text.split("\n") } });
  }

  return (
    <>
      <div className="settings-field">
        <h3 className="settings-section">Voice memory</h3>
        <div className="settings-note">
          Each session keeps its own conversation. The entries below are saved on this Mac and shared with Inworld
          on your next call in any session. Leave out secrets.
        </div>
        <label>
          Personal memories
          <textarea
            rows={4}
            value={current?.memories.join("\n") ?? ""}
            placeholder="I prefer short answers with an example."
            disabled={busy || loading || !current}
            onChange={(e) => edit("memories", e.target.value)}
          />
        </label>
        <div className="settings-note">
          Say “Remember this” or add one preference per line. Remove a line to forget it. Your chat history stays intact.
        </div>
      </div>
      <div className="settings-field">
        <label>
          Vocabulary
          <textarea
            rows={3}
            value={current?.vocabulary.join("\n") ?? ""}
            placeholder={"Daylight\nWebRTC"}
            spellCheck={false}
            disabled={busy || loading || !current}
            onChange={(e) => edit("vocabulary", e.target.value)}
          />
        </label>
        <div className="settings-note">
          Add names and technical terms that voice mishears, one per line. Each list holds up to 20 entries.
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
    </>
  );
}
