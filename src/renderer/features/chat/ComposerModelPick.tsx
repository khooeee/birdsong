import { useEffect, useEffectEvent, useRef, useState } from "react";
import { formatAgentError } from "../../../shared/formatAgentError";
import type { SessionConfigSelect } from "../../../shared/sessionConfigSelect";
import { ModelPopup } from "../modelPicker/ModelPopup";
import { modelRows } from "../modelPicker/modelRows";

interface Props {
  sessionId: string;
  label: string;
  onError: (message: string) => void;
}

/** Clickable model label that opens the agent's models with a filter box, as does the Choose Model shortcut. */
export function ComposerModelPick({ sessionId, label, onError }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const loading = useRef(false);
  const [selects, setSelects] = useState<SessionConfigSelect[] | null>(null);
  const model = selects?.find((option) => option.category === "model");
  const fail = (error: unknown) => onError(`Could not change ${label}: ${formatAgentError(error)}`);

  const toggle = () => {
    if (selects) {
      setSelects(null);
      return;
    }
    // Connecting the agent can take a moment; a second press must not reopen the list later.
    if (loading.current) return;
    loading.current = true;
    void window.birdsong.getConfigPickers(sessionId)
      .then(({ options }) => setSelects(options), fail)
      .finally(() => { loading.current = false; });
  };
  const choose = (configId: string, value: string) => {
    setSelects(null);
    void window.birdsong.setConfigOption(sessionId, configId, value).catch(fail);
  };

  const onChooseModel = useEffectEvent(toggle);
  useEffect(() => {
    const listener = () => onChooseModel();
    window.addEventListener("birdsong:choose-model", listener);
    return () => window.removeEventListener("birdsong:choose-model", listener);
  }, []);

  return (
    <>
      {" · "}
      <button ref={button} type="button" className="composer-meta-pick" onClick={toggle}>{label}</button>
      {selects && model && (
        <ModelPopup source={button} rows={modelRows(model)} value={model.currentValue}
          onPick={(value) => choose(model.id, value)} onDismiss={() => setSelects(null)}>
          {selects.filter((option) => option.category === "model_config").map((setting) => (
            <label key={setting.id} className="model-popup-setting">
              {setting.name}
              <select value={setting.currentValue} onChange={(event) => choose(setting.id, event.target.value)}>
                {modelRows(setting).map(({ value, name }) => <option key={value} value={value}>{name}</option>)}
              </select>
            </label>
          ))}
        </ModelPopup>
      )}
    </>
  );
}
