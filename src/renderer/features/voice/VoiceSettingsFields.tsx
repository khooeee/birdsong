import { useEffect, useState } from "react";
import { voiceIdleMinutesError } from "../../../shared/voiceIdleMinutesError";
import { ModalSelect } from "../modals/ModalSelect";
import type { SettingsFieldsProps } from "../settings/SettingsFieldsProps";
import { VoiceNameField } from "../voicePicker/VoiceNameField";
import { VoiceVocabularyField } from "./VoiceVocabularyField";
import { VOICE_LANGUAGES } from "./voiceLanguages";

/** Stand-in shown for a saved key, which never leaves main. */
const KEY_MASK = "•".repeat(16);

/** Inworld key (write-only; stored encrypted in main; clear the field to remove it), voice, language, idle timeout. */
export function VoiceSettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  const keyInfo = draft.voiceKeyInfo;
  // Keep a previously typed language available if the user changes their mind before saving.
  const [savedLanguage] = useState(draft.voiceLanguage);
  const key = draft.voiceKey;
  const savedKey = keyInfo?.hasKey ? KEY_MASK : "";

  useEffect(() => {
    void window.birdsong.getVoiceKeyInfo().then((voiceKeyInfo) => onChange({ voiceKeyInfo }));
  }, [onChange]);

  return (
    <>
      <div className="settings-field">
        <label>
          Inworld API key
          <input
            type="password"
            value={key ?? savedKey}
            disabled={busy || !keyInfo}
            onFocus={(e) => key === null && e.target.select()}
            onChange={(e) => {
              const value = e.target.value;
              onChange({ voiceKey: value === savedKey ? null : value.replace(/•/g, "") });
            }}
            placeholder="Paste the key from the Inworld Portal"
            spellCheck={false}
            autoComplete="off"
          />
        </label>
        <div className="settings-note">
          Inworld transcribes your speech and reads replies aloud. Your session’s agent handles the prompts.
        </div>
        {keyInfo && !keyInfo.secure && (
          <div className="settings-warning">No OS keyring found, so the key is only obfuscated on disk.</div>
        )}
      </div>
      <VoiceNameField
        value={draft.voiceName}
        hasKey={keyInfo?.hasKey ?? false}
        busy={busy}
        onChange={(voiceName) => onChange({ voiceName })}
      />
      <div className="settings-field">
        <label>
          Language
          <ModalSelect
            value={draft.voiceLanguage}
            disabled={busy}
            onChange={(e) => onChange({ voiceLanguage: e.target.value })}
          >
            {!VOICE_LANGUAGES.includes(savedLanguage) && (
              <option value={savedLanguage}>{savedLanguage} (custom)</option>
            )}
            {VOICE_LANGUAGES.map((language) => (
              <option key={language} value={language}>{language}</option>
            ))}
          </ModalSelect>
        </label>
        <div className="settings-note">The transcription language takes effect on the next call.</div>
      </div>
      <div className="settings-field">
        <label>
          Turn voice off after idle minutes
          <input
            type="number"
            min={1}
            value={draft.voiceIdleMinutes}
            disabled={busy}
            onChange={(e) => onChange({ voiceIdleMinutes: e.target.value })}
          />
        </label>
        {voiceIdleMinutesError(draft.voiceIdleMinutes) && (
          <div className="settings-warning" role="alert">{voiceIdleMinutesError(draft.voiceIdleMinutes)}</div>
        )}
      </div>
      <VoiceVocabularyField draft={draft} busy={busy} onChange={onChange} />
    </>
  );
}
