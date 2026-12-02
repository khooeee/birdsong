import { formatResumeTime } from "../sessions/formatResumeTime";

/**
 * Says when a session stopped by its usage limit continues by itself, with ways to hand the work to another agent
 * now or call the wait off.
 */
export function ComposerResumeNotice({
  resumeAt,
  onContinue,
  onCancel,
}: {
  resumeAt: number;
  onContinue: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="composer-resume">
      Continues automatically {formatResumeTime(resumeAt)}
      {" · "}
      <button type="button" className="composer-meta-pick" onClick={onContinue}>Continue with…</button>
      {" · "}
      <button type="button" className="composer-meta-pick" onClick={onCancel}>Cancel</button>
    </div>
  );
}
