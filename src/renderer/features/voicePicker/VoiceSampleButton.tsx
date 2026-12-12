import { LineIcon } from "../icons/LineIcon";

type Props = {
  voiceId: string;
  name: string;
  phase?: "loading" | "playing";
  disabled?: boolean;
  tabIndex?: number;
  onToggle: (voiceId: string) => void;
};

export function VoiceSampleButton({ voiceId, name, phase, disabled, tabIndex, onToggle }: Props) {
  const label = phase === "loading" ? "Cancel loading" : phase === "playing" ? "Stop sample" : "Play sample";
  return (
    <button
      type="button"
      className="btn voice-sample"
      disabled={disabled || !voiceId.trim()}
      aria-label={`${label} for ${name}`}
      title={label}
      tabIndex={tabIndex}
      data-phase={phase}
      onClick={() => onToggle(voiceId)}
    >
      <LineIcon size={16} fill="currentColor" stroke="none">
        {phase === "loading" ? <path d="M2 10h4v4H2zm8 0h4v4h-4zm8 0h4v4h-4z" /> :
          phase === "playing" ? <rect x="5" y="5" width="14" height="14" rx="2" /> :
            <path d="M6 3v18l15-9z" />}
      </LineIcon>
    </button>
  );
}
