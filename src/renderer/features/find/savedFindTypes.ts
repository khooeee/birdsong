import { FIND_HIT_TYPES, type FindHitType } from "./findHitTypes";

const STORAGE_KEY = "birdsong:find-history-types";

/** The types Find in History shows on this Mac: the last choice, or only messages before the first one. */
export const savedFindTypes = {
  read(): FindHitType[] {
    const saved = localStorage.getItem(STORAGE_KEY)?.split(",") ?? ["messages"];
    return (Object.keys(FIND_HIT_TYPES) as FindHitType[]).filter((type) => saved.includes(type));
  },

  write(types: FindHitType[]): void {
    localStorage.setItem(STORAGE_KEY, types.join(","));
  },
};
