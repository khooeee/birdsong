import { InworldPicker } from "./InworldPicker";
import { modelOptions } from "./modelOptions";
import { useInworldCatalog } from "./useInworldCatalog";

type Props = {
  value: string;
  hasKey: boolean;
  busy: boolean;
  onChange: (modelId: string) => void;
};

export function VoiceModelField({ value, hasKey, busy, onChange }: Props) {
  const { items: models, loading, error, refresh } = useInworldCatalog(hasKey, window.birdsong.listVoiceModels);

  return (
    <div className="settings-field">
      <InworldPicker
        label="Language model"
        settingsSearch="Language model (LLM)"
        placeholder={models.length ? "Search or enter a model ID" : "Enter a model ID"}
        items={models}
        optionsFor={modelOptions}
        value={value}
        disabled={busy}
        onChange={onChange}
      />
      {!hasKey && <div className="settings-note">Save your Inworld API key to browse models.</div>}
      {loading && !models.length && <div className="settings-note">Loading models…</div>}
      {error && <div className="settings-warning">Could not load models. {error}</div>}
      <div className="settings-note">
        {models.length > 0 && "Models with tool calling appear first. "}
        <a href="https://inworld.ai/models" target="_blank" rel="noopener noreferrer">
          Browse Inworld models
        </a>
        {hasKey && (
          <>
            {" · "}
            <button type="button" className="link-button" disabled={busy || loading} onClick={refresh}>
              {loading && models.length > 0 ? "Refreshing…" : "Refresh models"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
