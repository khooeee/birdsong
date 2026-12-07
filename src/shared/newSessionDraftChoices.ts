import type { SessionConfigSelect } from "./sessionConfigSelect";

export interface NewSessionDraftChoices {
  options: SessionConfigSelect[];
  supportsPlanning: boolean;
  /** Live steering answer from this draft's connection; corrects the persisted badge. */
  supportsSteering?: boolean;
}
