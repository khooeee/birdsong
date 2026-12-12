import type { SettingsFieldsProps } from "./SettingsFieldsProps";

export function OpenTelemetrySettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  return (
    <div className="settings-field">
      <h3 className="settings-section">Traces</h3>
      <label>
        OpenTelemetry server
        <input
          type="text"
          value={draft.otlpEndpoint}
          placeholder="http://127.0.0.1:4318"
          disabled={busy}
          spellCheck={false}
          onChange={(e) => onChange({ otlpEndpoint: e.target.value })}
        />
      </label>
      <div className="settings-note">
        Sends each turn's timing, model, tool names and errors over OTLP. Prompts, replies, commands and file contents
        stay out. Leave empty to send nothing.
      </div>
    </div>
  );
}
