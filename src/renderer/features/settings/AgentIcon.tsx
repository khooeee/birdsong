import { LineIcon } from "../icons/LineIcon";

export function AgentIcon() {
  return (
    <LineIcon size={16}>
      <rect x="4" y="8" width="16" height="12" rx="2" />
      <path d="M12 4v4M2 12v4m20-4v4M9 13v2m6-2v2" />
    </LineIcon>
  );
}
