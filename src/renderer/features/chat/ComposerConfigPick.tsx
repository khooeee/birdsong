import { useRef, useState } from "react";
import type { ConfigMenuCategory } from "../../../shared/configMenuCategory";
import { formatAgentError } from "../../../shared/formatAgentError";
import type { SessionConfigSelect } from "../../../shared/sessionConfigSelect";
import { ModelPopup } from "../modelPicker/ModelPopup";
import { modelRows } from "../modelPicker/modelRows";

interface Props {
  sessionId: string;
  category: ConfigMenuCategory;
  label: string;
  onError: (message: string) => void;
}

/** Clickable model or effort label that opens the agent's picker: a native menu, or a filterable long model list. */
export function ComposerConfigPick({ sessionId, category, label, onError }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const [selects, setSelects] = useState<SessionConfigSelect[] | null>(null);
  const model = selects?.find((option) => option.category === "model");
  const fail = (error: unknown) => onError(`Could not change ${label}: ${formatAgentError(error)}`);

  const toggle = () => {
    if (selects) setSelects(null);
    else void window.birdsong.showConfigMenu(sessionId, category).then(setSelects, fail);
  };
  const choose = (configId: string, value: string) => {
    setSelects(null);
    button.current?.focus();
    void window.birdsong.setConfigOption(sessionId, configId, value).catch(fail);
  };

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
