import { createContext } from "react";
import type { SessionBookmarksStore } from "./SessionBookmarksStore";

export const SessionBookmarksContext = createContext<SessionBookmarksStore | null>(null);
