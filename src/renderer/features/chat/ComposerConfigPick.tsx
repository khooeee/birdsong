import { useEffect, useEffectEvent, useRef, useState } from "react";
import { formatAgentError } from "../../../shared/formatAgentError";
import type { SessionConfigSelect } from "../../../shared/sessionConfigSelect";
import type { ChoiceKind } from "../choicePicker/choiceKind";
import { ChoicePopup } from "../choicePicker/ChoicePopup";
import { choiceRows } from "../choicePicker/choiceRows";

interface Props {
  sessionId: string;
  kind: ChoiceKind;
  label: string;
  onError: (message: string) => void;
}

/** Clickable model or effort label that opens the agent's choices with a filter box, as do their shortcuts. */
export function ComposerConfigPick({ sessionId, kind, label, onError }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const request = useRef<symbol | null>(null);
  const [selects, setSelects] = useState<SessionConfigSelect[] | null>(null);
  const picker = selects?.find((option) => option.category === (kind === "model" ? "model" : "thought_level"));
  const fail = (error: unknown) => onError(`Could not change ${label}: ${formatAgentError(error)}`);

  const close = () => {
    request.current = null;
    setSelects(null);
  };
  const toggle = () => {
    if (selects) {
      close();
      return;
    }
    // Connecting the agent can take a moment; a second press must not reopen the list later.
    if (request.current) return;
    const current = Symbol();
    request.current = current;
    void window.birdsong.getConfigPickers(sessionId).then(({ options }) => {
      if (request.current !== current) return;
      request.current = null;
      setSelects(options);
    }, (error: unknown) => {
      if (request.current === current) request.current = null;
      fail(error);
    });
  };
  const choose = (configId: string, value: string) => {
    setSelects(null);
    void window.birdsong.setConfigOption(sessionId, configId, value).catch(fail);
  };

  // The other list's shortcut closes this one first, so focus returns to where the user was typing.
  const onChoose = useEffectEvent((chosen: ChoiceKind) => (chosen === kind ? toggle() : close()));
  useEffect(() => {
    const onModel = () => onChoose("model");
    const onEffort = () => onChoose("effort");
    window.addEventListener("birdsong:choose-model", onModel);
    window.addEventListener("birdsong:choose-effort", onEffort);
    return () => {
      window.removeEventListener("birdsong:choose-model", onModel);
      window.removeEventListener("birdsong:choose-effort", onEffort);
    };
  }, []);

  return (
    <>
      {" · "}
      <button ref={button} type="button" className="composer-meta-pick" onClick={toggle}>{label}</button>
      {selects && picker && (
        <ChoicePopup kind={kind} source={button} rows={choiceRows(picker)} value={picker.currentValue}
          onPick={(value) => choose(picker.id, value)} onDismiss={() => setSelects(null)}>
          {kind === "model" && selects.filter((option) => option.category === "model_config").map((setting) => (
            <label key={setting.id} className="choice-popup-setting">
              {setting.name}
              <select value={setting.currentValue} onChange={(event) => choose(setting.id, event.target.value)}>
                {choiceRows(setting).map(({ value, name }) => <option key={value} value={value}>{name}</option>)}
              </select>
            </label>
          ))}
        </ChoicePopup>
      )}
    </>
  );
}
