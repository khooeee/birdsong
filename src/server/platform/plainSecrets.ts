import type { SecretCipher } from "../../main/platform/SecretCipher";

/**
 * Secrets in files only this account can read. A server has no unlocked keychain to encrypt them with, and a key
 * kept beside them would protect nothing.
 */
export const plainSecrets: SecretCipher = {
  suffix: ".server",
  available: async () => true,
  secure: async () => false,
  encrypt: async (value) => `${value}\n`,
  decrypt: async (text) => ({ value: text.trim(), stale: false }),
};
