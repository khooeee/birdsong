import { memo } from "react";
import type { InworldVoice } from "../../../shared/inworldVoice";
import { LineIcon } from "../icons/LineIcon";
import { VoiceSampleButton } from "./VoiceSampleButton";
import { voiceTraits } from "./voiceTraits";

type Props = {
  id: string;
  voice: InworldVoice;
  active: boolean;
  phase?: "loading" | "playing";
  tags?: string[];
  onPreview: (id: string) => void;
  onChoose: (id: string) => void;
  onTag: (group: "Tags", value: string) => void;
};

export const VoiceBrowserRow = memo(function VoiceBrowserRow(props: Props) {
  const { id, voice, active, phase, tags, onPreview, onChoose, onTag } = props;
  const tabIndex = active ? 0 : -1;
  const traits = voiceTraits(voice);
  return (
    <div className="voice-result" id={id} role="row" aria-selected={active}>
      <div role="gridcell">
        <VoiceSampleButton voiceId={voice.voiceId} name={voice.displayName} phase={phase}
          tabIndex={tabIndex} onToggle={onPreview} />
      </div>
      <div role="gridcell">
        <button type="button" className="voice-choice" title={voice.voiceId} tabIndex={tabIndex}
          onClick={() => onChoose(voice.voiceId)}>
          <span className="voice-result-heading">
            <strong>{voice.displayName}</strong>
            {traits && <span>{traits}</span>}
            {active && <LineIcon size={18} strokeWidth="2.5"><path d="m5 12 4 4 10-10" /></LineIcon>}
          </span>
          {voice.description && <span className="voice-result-description">{voice.description}</span>}
        </button>
        {voice.tags.length > 0 && (
          <div className="voice-tags">
            {voice.tags.map((tag) => (
              <button key={tag} type="button" className="voice-chip" tabIndex={tabIndex}
                aria-pressed={tags?.includes(tag) ?? false} onClick={() => onTag("Tags", tag)}>
                <span>{tag}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});
