import type { SettingsFieldsProps } from "../settings/SettingsFieldsProps";

/** Stand-in shown for a saved key, which never leaves main. */
const KEY_MASK = "•".repeat(16);

/** The Inworld key: write-only and stored encrypted in main. Clear the field to remove it. */
export function VoiceKeyField({ draft, busy, onChange }: SettingsFieldsProps) {
  const { voiceKey, voiceKeyInfo } = draft;
  const savedKey = voiceKeyInfo?.hasKey ? KEY_MASK : "";
  return (
    <div className="settings-field">
      <label>
        Inworld API key
        <input
          type="password"
          value={voiceKey ?? savedKey}
          disabled={busy || !voiceKeyInfo}
          onFocus={(e) => voiceKey === null && e.target.select()}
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
      {voiceKeyInfo && !voiceKeyInfo.secure && (
        <div className="settings-warning">No OS keyring found, so the key is only obfuscated on disk.</div>
      )}
    </div>
  );
}
