/** An earned reset the account can spend now to restore its usage limits. */
export interface UsageResetCredit {
  id: string;
  title: string;
  /** Epoch ms when the reset expires. */
  expiresAt: number;
}
