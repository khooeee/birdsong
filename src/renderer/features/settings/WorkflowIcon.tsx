import { LineIcon } from "../icons/LineIcon";

/** Two steps and the path between them: Settings → Workflows. */
export function WorkflowIcon() {
  return (
    <LineIcon size={16}>
      <rect x="3" y="3" width="8" height="8" rx="2" />
      <rect x="13" y="13" width="8" height="8" rx="2" />
      <path d="M7 11v4a2 2 0 0 0 2 2h4" />
    </LineIcon>
  );
}
