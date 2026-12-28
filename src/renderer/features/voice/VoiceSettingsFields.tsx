import { useEffect, useState } from "react";
import { voiceIdleMinutesError } from "../../../shared/voiceIdleMinutesError";
import { remoteComputer } from "../computers/remoteComputer";
import { ModalSelect } from "../modals/ModalSelect";
import type { SettingsFieldsProps } from "../settings/SettingsFieldsProps";
import { VoiceNameField } from "../voicePicker/VoiceNameField";
import { VoiceKeyField } from "./VoiceKeyField";
import { VoiceVocabularyField } from "./VoiceVocabularyField";
import { VOICE_LANGUAGES } from "./voiceLanguages";

/** Inworld key (another computer's can only be changed there), voice, language, idle timeout and vocabulary. */
export function VoiceSettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  const keyInfo = draft.voiceKeyInfo;
  // Keep a previously typed language available if the user changes their mind before saving.
  const [savedLanguage] = useState(draft.voiceLanguage);

  useEffect(() => {
    void window.birdsong.getVoiceKeyInfo().then((voiceKeyInfo) => onChange({ voiceKeyInfo }));
  }, [onChange]);

  return (
    <>
      {remoteComputer === null ? (
        <VoiceKeyField draft={draft} busy={busy} onChange={onChange} />
      ) : (
        <div className="settings-note">
          Voice uses the Inworld API key saved on {remoteComputer}
          {keyInfo?.hasKey === false && ", which has none yet. Add it there in Settings → Voice, or with birdsong-server key voice"}.
        </div>
      )}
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
