'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  PartySuggestion,
  filterAndRankParties,
  filterAndRankStrings,
} from '@/lib/form-nav';

/**
 * Preloads customer parties and item masters (packaging + description) once on page load
 * so Add/Edit LR dropdowns filter instantaneously (0ms) on focus and every keystroke.
 */
export function useBookingDropdownPreload(logisticId?: string) {
  const [preloadedParties, setPreloadedParties] = useState<PartySuggestion[]>([]);
  const [preloadedPackaging, setPreloadedPackaging] = useState<string[]>([]);
  const [preloadedDescriptions, setPreloadedDescriptions] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;

    const partiesUrl = logisticId
      ? `/api/admin/bookings/suggest-customers?preload=true&logisticId=${encodeURIComponent(logisticId)}`
      : '/api/admin/bookings/suggest-customers?preload=true';
    const mastersUrl = logisticId
      ? `/api/admin/masters?type=all&logisticId=${encodeURIComponent(logisticId)}`
      : '/api/admin/masters?type=all';

    const dedupeNames = (arr: any[]) => {
      const seen = new Set<string>();
      const out: string[] = [];
      for (const m of arr) {
        const clean = m?.name?.trim();
        if (!clean) continue;
        const key = clean.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          out.push(clean);
        }
      }
      return out;
    };

    Promise.all([
      fetch(partiesUrl).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch(mastersUrl).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([parties, masters]) => {
      if (cancelled) return;
      if (Array.isArray(parties)) {
        setPreloadedParties(parties);
      }
      if (masters) {
        if (Array.isArray(masters.packaging)) {
          setPreloadedPackaging(dedupeNames(masters.packaging));
        }
        if (Array.isArray(masters.description)) {
          setPreloadedDescriptions(dedupeNames(masters.description));
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [logisticId]);

  const mergeRemoteParties = useCallback((remote: PartySuggestion[]) => {
    if (!Array.isArray(remote) || remote.length === 0) return;
    setPreloadedParties((prev) => {
      const map = new Map(prev.map((p) => [p.name.toLowerCase(), p]));
      let changed = false;
      for (const item of remote) {
        if (!item?.name) continue;
        const key = item.name.trim().toLowerCase();
        if (!map.has(key)) {
          map.set(key, item);
          changed = true;
        }
      }
      return changed ? Array.from(map.values()) : prev;
    });
  }, []);

  const getPartyMatches = useCallback(
    (query: string) => {
      const q = (query || '').trim();
      const filtered = filterAndRankParties(preloadedParties, q, 15);
      const isExact = q.length > 0 && preloadedParties.some((p) => p.name.toLowerCase() === q.toLowerCase());
      const matches = isExact && filtered.length <= 1 ? preloadedParties.slice(0, 15) : filtered;
      const highlightIdx =
        !isExact && q.length > 0 && matches.length > 0 && matches[0].name.toLowerCase().startsWith(q.toLowerCase())
          ? 0
          : -1;
      return { matches, highlightIdx };
    },
    [preloadedParties]
  );

  const getMasterMatches = useCallback(
    (type: 'packaging' | 'description', query: string) => {
      const pool = type === 'packaging' ? preloadedPackaging : preloadedDescriptions;
      const q = (query || '').trim();
      const filtered = filterAndRankStrings(pool, q, 20);
      const isExact = q.length > 0 && pool.some((p) => p.toLowerCase() === q.toLowerCase());
      const matches = isExact && filtered.length <= 1 ? pool.slice(0, 20) : filtered;
      const highlightIdx =
        !isExact && q.length > 0 && matches.length > 0 && matches[0].toLowerCase().startsWith(q.toLowerCase())
          ? 0
          : -1;
      return { matches, highlightIdx };
    },
    [preloadedPackaging, preloadedDescriptions]
  );

  return {
    preloadedParties,
    mergeRemoteParties,
    getPartyMatches,
    getMasterMatches,
  };
}
