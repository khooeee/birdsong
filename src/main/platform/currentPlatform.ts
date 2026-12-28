import type { Platform } from "./Platform";

let current: Platform | null = null;

/** Set once, first thing at launch. Read it when it is needed, never while a module loads. */
export const currentPlatform = {
  set(platform: Platform): void {
    current = platform;
  },

  get(): Platform {
    if (!current) throw new Error("Birdsong's platform is read before launch set it.");
    return current;
  },
};
