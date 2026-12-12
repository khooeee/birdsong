import { useEffect, useState } from "react";
import type { SecretKeyInfo } from "../../../shared/secretKeyInfo";
import { VOICE_REASONING_EFFORTS, type VoiceReasoningEffort } from "../../../shared/voiceReasoningEffort";
import { ModalSelect } from "../modals/ModalSelect";
import type { SettingsFieldsProps } from "../settings/SettingsFieldsProps";
import { VoiceNameField } from "../voicePicker/VoiceNameField";
import { VOICE_LANGUAGES } from "./voiceLanguages";

/** Stand-in shown for a saved key, which never leaves main. */
const KEY_MASK = "•".repeat(16);

const REASONING_LABELS: Record<VoiceReasoningEffort, string> = {
  NONE: "None (fastest)",
  MINIMAL: "Minimal",
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  DEFAULT: "Model default",
};

/** Inworld key (write-only; stored encrypted in main; clear the field to remove it), model, reasoning, voice, language, idle timeout. */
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
        {keyInfo && !keyInfo.secure && (
          <div className="settings-warning">No OS keyring found, so the key is only obfuscated on disk.</div>
        )}
      </div>
      <div className="settings-field">
        <label data-settings-search="Language model (LLM)">
          Language model
          <input value={draft.voiceModel} disabled={busy} onChange={(e) => onChange({ voiceModel: e.target.value })} spellCheck={false} />
        </label>
        <div className="settings-note">
          See available models at{" "}
          <a href="https://inworld.ai/models" target="_blank" rel="noopener noreferrer">
            inworld.ai/models
          </a>
          .
        </div>
      </div>
      <div className="settings-field">
        <label>
          Reasoning
          <ModalSelect
            value={draft.voiceReasoning}
            disabled={busy}
            onChange={(e) => onChange({ voiceReasoning: e.target.value as VoiceReasoningEffort })}
          >
            {VOICE_REASONING_EFFORTS.map((effort) => (
              <option key={effort} value={effort}>
                {REASONING_LABELS[effort]}
              </option>
            ))}
          </ModalSelect>
        </label>
        <div className="settings-note">Reasoning delays spoken replies. Some models reject some levels.</div>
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
        <div className="settings-note">Changes to the language model, reasoning and language take effect the next time you connect.</div>
      </div>
      <label>
        Turn voice off after idle minutes (0 = never)
        <input
          type="number"
          min={0}
          value={draft.voiceIdleMinutes}
          disabled={busy}
          onChange={(e) => onChange({ voiceIdleMinutes: e.target.value })}
        />
      </label>
    </>
  );
}
