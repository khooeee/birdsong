import { memo } from "react";

type Props = {
  id: string;
  index: number;
  name: string;
  traits?: string;
  description?: string;
  active: boolean;
  chosen: boolean;
  onPick: (index: number) => void;
};

export const InworldOptionRow = memo(function InworldOptionRow(props: Props) {
  const { id, index, name, traits, description, active, chosen, onPick } = props;
  return (
    <div
      id={id}
      role="option"
      className="voice-option"
      aria-selected={active}
      data-chosen={chosen || undefined}
      title={description || undefined}
      onClick={() => onPick(index)}
    >
      <div className="voice-option-head">
        <span className="voice-option-name">{name}</span>
        {traits && <span className="voice-option-traits">{traits}</span>}
      </div>
      {description && <div className="voice-option-description">{description}</div>}
    </div>
  );
});
