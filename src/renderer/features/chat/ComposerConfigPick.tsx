import { useEffect, useEffectEvent, useRef, useState } from "react";
import { formatAgentError } from "../../../shared/formatAgentError";
import type { SessionConfigSelect } from "../../../shared/sessionConfigSelect";
import { choiceCategory } from "../choicePicker/choiceCategory";
import type { ChoiceKind } from "../choicePicker/choiceKind";
import { ChoicePopup } from "../choicePicker/ChoicePopup";
import { choiceRows } from "../choicePicker/choiceRows";
import { ModalSelect } from "../modals/ModalSelect";
import { listenForWindowEvents } from "../shortcuts/listenForWindowEvents";

interface Props {
  sessionId: string;
  kind: ChoiceKind;
  label: string;
  /** Stands out, for a speed that costs more. */
  highlighted?: boolean;
  onError: (message: string) => void;
}

/** Clickable model, effort or speed label that opens the agent's choices with a filter box, as do the shortcuts of the first two. */
export function ComposerConfigPick({ sessionId, kind, label, highlighted, onError }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const request = useRef<symbol | null>(null);
  const [selects, setSelects] = useState<SessionConfigSelect[] | null>(null);
  const picker = selects?.find((option) => option.category === choiceCategory[kind]);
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
  useEffect(() => listenForWindowEvents({
    "birdsong:choose-model": () => onChoose("model"),
    "birdsong:choose-effort": () => onChoose("effort"),
  }), []);

  return (
    <>
      {" · "}
      <button ref={button} type="button" className={`composer-meta-pick${highlighted ? " highlighted" : ""}`} onClick={toggle}>{label}</button>
      {selects && picker && (
        <ChoicePopup kind={kind} source={button} rows={choiceRows(picker)} value={picker.currentValue}
          onPick={(value) => choose(picker.id, value)} onDismiss={() => setSelects(null)}>
          {kind === "model" && selects.filter((option) => option.category === "model_config").map((setting) => (
            <label key={setting.id} className="choice-popup-setting">
              {setting.name}
              <ModalSelect value={setting.currentValue} onChange={(event) => choose(setting.id, event.target.value)}>
                {choiceRows(setting).map(({ value, name }) => <option key={value} value={value}>{name}</option>)}
              </ModalSelect>
            </label>
          ))}
        </ChoicePopup>
      )}
    </>
  );
}
