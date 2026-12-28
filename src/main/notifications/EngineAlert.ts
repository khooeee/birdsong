/** Something to tell the user at this computer. Phones get their own push. */
export interface EngineAlert {
  title: string;
  subtitle?: string;
  body: string;
  /** The session a click opens. */
  sessionId?: string;
  /** Skip it while the user looks at that session. */
  unlessOpen?: boolean;
}
