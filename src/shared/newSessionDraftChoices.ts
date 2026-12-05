import type { SessionConfigSelect } from "./sessionConfigSelect";

export interface NewSessionDraftChoices {
  options: SessionConfigSelect[];
  supportsPlanning: boolean;
}
