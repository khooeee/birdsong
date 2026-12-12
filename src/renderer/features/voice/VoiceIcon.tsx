import { LineIcon } from "../icons/LineIcon";

export function VoiceIcon({ size = 18 }: { size?: number }) {
  return (
    <LineIcon size={size} strokeWidth="2.5">
      <path d="M3 10v4M7.5 6v12M12 3v18M16.5 8v8M21 10v4" />
    </LineIcon>
  );
}
