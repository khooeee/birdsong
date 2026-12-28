import { safeStorage } from "electron";
import type { SecretCipher } from "../SecretCipher";

/** Secrets encrypted with safeStorage (OS keychain). */
export const electronSecrets: SecretCipher = {
  suffix: "",

  available: () => safeStorage.isAsyncEncryptionAvailable(),

  /** Linux without a keyring falls back to a fixed key. */
  async secure() {
    if (!(await safeStorage.isAsyncEncryptionAvailable())) return false;
    return process.platform !== "linux" || safeStorage.getSelectedStorageBackend() !== "basic_text";
  },

  async encrypt(value) {
    return (await safeStorage.encryptStringAsync(value)).toString("base64");
  },

  async decrypt(text) {
    const { result, shouldReEncrypt } = await safeStorage.decryptStringAsync(Buffer.from(text.trim(), "base64"));
    return { value: result, stale: shouldReEncrypt };
  },
};
