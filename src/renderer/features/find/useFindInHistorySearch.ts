import { useEffect, useMemo, useRef, useState } from "react";
import type { FindInSessionsHit } from "../../../shared/findInSessionsHit";
import type { FindHitType } from "./findHitTypes";
import { groupFindHits } from "./groupFindHits";
import { useFindHitTypes } from "./useFindHitTypes";

/** With more sessions than this, their matches start collapsed. */
const MAX_OPEN_SESSIONS = 5;

/** Search state for Find in History; survives modal close while the hook stays mounted. */
export function useFindInHistorySearch(open: boolean) {
  const [query, setQuery] = useState("");
  const [searchedQuery, setSearchedQuery] = useState<string | null>(null);
  const [hits, setHits] = useState<FindInSessionsHit[]>([]);
  const [scanned, setScanned] = useState(0);
  const [totalSessions, setTotalSessions] = useState(0);
  /** Sessions opened or collapsed by hand; the rest follow how many sessions show. */
  const [openChoices, setOpenChoices] = useState<ReadonlyMap<string, boolean>>(() => new Map());
  const [selected, setSelected] = useState(0);
  const [searching, setSearching] = useState(false);
  const searchIdRef = useRef(0);
  const pendingHitsRef = useRef<FindInSessionsHit[]>([]);
  const progressRef = useRef({ scanned: 0, total: 0 });

  const trimmed = query.trim();
  const queryMatchesSearch = searchedQuery !== null && searchedQuery === trimmed;
  const { shownTypes, shownHits, typeCounts, toggleType, setRevealed } = useFindHitTypes(hits);
  const groups = useMemo(() => groupFindHits(shownHits), [shownHits]);
  const openSessions = useMemo(() => {
    const openByDefault = groups.length <= MAX_OPEN_SESSIONS;
    const ids = groups.map((group) => group.sessionId);
    return new Set(ids.filter((id) => openChoices.get(id) ?? openByDefault));
  }, [groups, openChoices]);
  const visibleHits = useMemo(
    () => groups.flatMap((group) => (openSessions.has(group.sessionId) ? group.hits : [])),
    [groups, openSessions],
  );
  const allCollapsed = groups.length > 0 && openSessions.size === 0;
  const hasResults = !searching && queryMatchesSearch && hits.length > 0;
  /** Hidden types with matches, when nothing else matched. */
  const hiddenTypes = hasResults && !shownHits.length
    ? (Object.keys(typeCounts) as FindHitType[]).filter((type) => typeCounts[type] > 0)
    : [];
  const scanComplete = searching && totalSessions > 0 && scanned >= totalSessions;
  const showToggleAll = !searching && groups.length > 0 && shownHits.length < 1000;

  useEffect(() => {
    const unsubProgress = window.birdsong.onFindProgress(({
      searchId,
      scanned: nextScanned,
      total,
    }) => {
      if (searchId !== searchIdRef.current) return;
      progressRef.current = { scanned: nextScanned, total };
      setScanned(nextScanned);
      setTotalSessions(total);
    });
    const unsubChunk = window.birdsong.onFindChunk(({ searchId, added }) => {
      if (searchId !== searchIdRef.current) return;
      if (added.length) pendingHitsRef.current.push(...added);
    });
    const unsubDone = window.birdsong.onFindDone(({ searchId }) => {
      if (searchId !== searchIdRef.current) return;
      setScanned(progressRef.current.scanned);
      setTotalSessions(progressRef.current.total);
      setSearching(false);
      setHits(pendingHitsRef.current.slice());
      setSelected(0);
    });
    return () => {
      unsubProgress();
      unsubChunk();
      unsubDone();
      void window.birdsong.stopFindInSessions();
    };
  }, []);

  useEffect(() => {
    if (open) void window.birdsong.prepareFindInSessions();
  }, [open]);

  useEffect(() => {
    if (!open && searching) void window.birdsong.stopFindInSessions();
  }, [open, searching]);

  const runSearch = () => {
    if (!trimmed || searching) return;
    pendingHitsRef.current = [];
    setHits([]);
    setScanned(0);
    setTotalSessions(0);
    setOpenChoices(new Map());
    setRevealed([]);
    setSelected(0);
    setSearchedQuery(trimmed);
    setSearching(true);
    const searchId = searchIdRef.current + 1;
    searchIdRef.current = searchId;
    void window.birdsong.findInSessions(trimmed, searchId);
  };

  const stopSearch = () => {
    void window.birdsong.stopFindInSessions();
  };

  const toggleGroup = (sessionId: string) => {
    setOpenChoices(new Map(openChoices).set(sessionId, !openSessions.has(sessionId)));
    setSelected(0);
  };

  const toggleAllGroups = () => {
    setOpenChoices(new Map([...openChoices, ...groups.map((group) => [group.sessionId, allCollapsed] as const)]));
    setSelected(0);
  };

  const showOrHideType = (type: FindHitType) => {
    toggleType(type);
    setSelected(0);
  };

  /** Show hidden types until the next search, leaving the saved choice alone. */
  const revealTypes = (types: FindHitType[]) => {
    setRevealed(types);
    setSelected(0);
  };

  const emptyLabel = (() => {
    if (searching) return null;
    if (searchedQuery === null || !queryMatchesSearch) return "Type a query and press Enter.";
    if (hits.length === 0) return "No matches";
    return null;
  })();

  return {
    query,
    setQuery,
    searchedQuery,
    searching,
    scanned,
    totalSessions,
    scanComplete,
    groups,
    visibleHits,
    openSessions,
    selected,
    setSelected,
    allCollapsed,
    showToggleAll,
    queryMatchesSearch,
    hasResults,
    shownTypes,
    typeCounts,
    hiddenTypes,
    toggleType: showOrHideType,
    revealTypes,
    emptyLabel,
    runSearch,
    stopSearch,
    toggleGroup,
    toggleAllGroups,
  };
}
