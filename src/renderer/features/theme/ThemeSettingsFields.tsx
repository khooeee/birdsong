import type { AppliedTheme } from "../../../shared/appliedTheme";
import { themeColorFields } from "../../../shared/themeColorFields";
import { themeColorsFor } from "../../../shared/themeColorsFor";
import { themePresets } from "../../../shared/themePresets";
import type { ThemeColor, ThemeSettings } from "../../../shared/themeSettings";
import { ModalSelect } from "../modals/ModalSelect";
import { useAppliedTheme } from "./useAppliedTheme";
import "./themeSettings.css";

type Props = {
  draft: ThemeSettings;
  busy: boolean;
  previewAppearance: AppliedTheme | undefined;
  onPreviewAppearance: (appearance: AppliedTheme) => void;
  onChange: (draft: ThemeSettings) => void;
  onPreset: (preset: ThemeSettings["preset"]) => void;
};

export function ThemeSettingsFields({ draft, busy, previewAppearance, onPreviewAppearance, onChange, onPreset }: Props) {
  const applied = useAppliedTheme();
  const appearance = previewAppearance ?? applied;
  const { colors } = themeColorsFor(draft, appearance);
  const custom = draft.preset === "custom" ? draft.custom : null;

  const changeColor = (field: ThemeColor, color: string) => {
    if (color === colors[field]) return;
    const palette = custom ?? { base: draft.preset === "custom" ? "birdsong" : draft.preset, light: {}, dark: {} };
    const overrides = { ...palette[appearance] };
    delete overrides[field];
    const next: ThemeSettings = { ...draft, preset: "custom", custom: { ...palette, [appearance]: overrides } };
    if (color !== themeColorsFor(next, appearance).colors[field]) overrides[field] = color;
    onChange(next);
  };

  const variantLabel = appearance === "light" ? "Light" : "Dark";
  return (
    <>
      <div className="settings-field">
        <h3 className="settings-section">Theme</h3>
        <label>
          Mode
          <ModalSelect
            value={draft.mode}
            disabled={busy}
            onChange={(event) => onChange({ ...draft, mode: event.target.value as ThemeSettings["mode"] })}
          >
            <option value="auto">Auto (system)</option>
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </ModalSelect>
        </label>
      </div>
      <div className="settings-field">
        <label>
          Preset
          <ModalSelect
            value={draft.preset}
            disabled={busy}
            onChange={(event) => onPreset(event.target.value as ThemeSettings["preset"])}
          >
            {Object.entries(themePresets).map(([id, preset]) => <option key={id} value={id}>{preset.label}</option>)}
            {draft.custom && <option value="custom">Custom</option>}
          </ModalSelect>
        </label>
        <p className="theme-preset-note settings-note">Selecting a preset saves immediately.</p>
      </div>
      <div className="settings-field">
        <label>
          Edit palette
          <ModalSelect
            value={appearance}
            disabled={busy}
            onChange={(event) => onPreviewAppearance(event.target.value as AppliedTheme)}
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </ModalSelect>
        </label>
        <div className="theme-color-grid">
          {(Object.keys(themeColorFields) as ThemeColor[]).map((field) => (
            <label className="theme-color-field" key={field}>
              {themeColorFields[field].label}
              <span>
                <input
                  type="color"
                  value={colors[field]}
                  disabled={busy}
                  onChange={(event) => changeColor(field, event.target.value)}
                />
                <code aria-hidden="true">{colors[field]}</code>
              </span>
            </label>
          ))}
        </div>
        <button
          type="button"
          className="btn"
          disabled={busy || !custom || !Object.keys(custom[appearance]).length}
          onClick={() => custom && onChange({ ...draft, custom: { ...custom, [appearance]: {} } })}
        >
          Reset {variantLabel} Colors
        </button>
      </div>
    </>
  );
}
