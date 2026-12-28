/** How secrets (Inworld, APNs and FCM keys, links to other computers) are kept on disk. */
export interface SecretCipher {
  /** Added to a secret's file name, since the app and the server can't read each other's. */
  readonly suffix: string;
  available(): Promise<boolean>;
  /** Whether the OS keychain protects them. */
  secure(): Promise<boolean>;
  /** Returns the file's text. */
  encrypt(value: string): Promise<string>;
  /** `stale` asks for the secret to be saved again. */
  decrypt(text: string): Promise<{ value: string; stale: boolean }>;
}
