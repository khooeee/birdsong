import { voiceKeyStore } from "./voiceKeyStore";

/** Share one request per catalog and saved key. Retry failed loads next time. */
export function inworldCatalog<T>(fetchList: (key: string) => Promise<T[]>) {
  let cached: Promise<T[]> | null = null;

  async function load() {
    const key = await voiceKeyStore.read();
    if (!key) throw new Error("Save your Inworld API key to load this list.");
    return fetchList(key);
  }

  return {
    list(refresh = false): Promise<T[]> {
      if (!cached || refresh) {
        const pending = load();
        cached = pending;
        pending.catch(() => {
          if (cached === pending) cached = null;
        });
      }
      return cached;
    },
    clear(): void {
      cached = null;
    },
  };
}
