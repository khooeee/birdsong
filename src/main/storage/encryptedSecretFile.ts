import * as fs from "node:fs/promises";
import type { SecretKeyInfo } from "../../shared/secretKeyInfo";
import { currentPlatform } from "../platform/currentPlatform";
import { isMissingFile } from "./isMissingFile";
import { writeFileAtomic } from "./writeFileAtomic";

/**
 * One secret string in app data, encrypted as the platform does it. Decrypted once per launch so
 * the keychain is not asked on every use. Warnings read `[tag] could not … name`.
 */
export function encryptedSecretFile(filePath: () => string, tag: string, name: string) {
  let cached: string | null | undefined;
  const cipher = () => currentPlatform.get().secrets;
  const file = () => filePath() + cipher().suffix;

  async function save(value: string): Promise<void> {
    await writeFileAtomic(file(), await cipher().encrypt(value), 0o600);
  }

  async function read(): Promise<string | null> {
    if (cached !== undefined) return cached;
    try {
      const { value, stale } = await cipher().decrypt(await fs.readFile(file(), "utf8"));
      cached = value || null;
      if (cached && stale) save(cached).catch(() => console.warn(`[${tag}] could not re-encrypt ${name}`));
    } catch (error) {
      if (!isMissingFile(error)) console.warn(`[${tag}] could not read ${name}`);
      cached = null;
    }
    return cached;
  }

  return {
    read,

    /** Encrypt and store `value`; throws when the OS cannot encrypt it. */
    async write(value: string): Promise<void> {
      if (!(await cipher().available())) {
        throw new Error("OS encryption is unavailable, so the key cannot be stored safely.");
      }
      await save(value);
      cached = value;
    },

    async remove(): Promise<void> {
      await fs.rm(file(), { force: true });
      cached = null;
    },

    async info(): Promise<SecretKeyInfo> {
      return { hasKey: !!(await read()), secure: await cipher().secure() };
    },
  };
}
