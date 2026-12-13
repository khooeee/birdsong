import { useEffect, useState } from "react";
import type { SecretKeyInfo } from "../../../shared/secretKeyInfo";
import { voiceIdleMinutesError } from "../../../shared/voiceIdleMinutesError";
import { ModalSelect } from "../modals/ModalSelect";
import type { SettingsFieldsProps } from "../settings/SettingsFieldsProps";
import { VoiceNameField } from "../voicePicker/VoiceNameField";
import { VoiceVocabularyField } from "./VoiceVocabularyField";
import { VOICE_LANGUAGES } from "./voiceLanguages";
import { VOICE_TURN_DETECTIONS } from "../../../shared/voiceTurnDetection";

/** Stand-in shown for a saved key, which never leaves main. */
const KEY_MASK = "•".repeat(16);

/** Inworld key (write-only; stored encrypted in main; clear the field to remove it), voice, language, idle timeout. */
export function VoiceSettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  const [keyInfo, setKeyInfo] = useState<SecretKeyInfo | null>(null);
  // Keep a previously typed language available if the user changes their mind before saving.
  const [savedLanguage] = useState(draft.voiceLanguage);
  const key = draft.voiceKey;

  useEffect(() => {
    void window.birdsong.getVoiceKeyInfo().then(setKeyInfo);
  }, []);

  return (
    <>
      <div className="settings-field">
        <label>
          Inworld API key
          <input
            type="password"
            value={key ?? (keyInfo?.hasKey ? KEY_MASK : "")}
            disabled={busy}
            onFocus={(e) => key === null && e.target.select()}
            onChange={(e) => onChange({ voiceKey: key === null ? e.target.value.replace(/•/g, "") : e.target.value })}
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
          Pause before sending
          <ModalSelect
            value={draft.voiceTurnDetection}
            disabled={busy}
            onChange={(e) => onChange({ voiceTurnDetection: e.target.value as typeof draft.voiceTurnDetection })}
          >
            {VOICE_TURN_DETECTIONS.map((d) => (
              <option key={d.value} value={d.value}>{d.label}</option>
            ))}
          </ModalSelect>
        </label>
        <div className="settings-note">
          How long transcription waits through pauses before your words go to the agent. Takes effect on the next call.
        </div>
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
