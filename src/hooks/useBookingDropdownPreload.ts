'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  PartySuggestion,
  filterAndRankParties,
  filterAndRankStrings,
} from '@/lib/form-nav';
import {
  PackagingDefaultRule,
  normalizeRateBasis,
  resolvePackagingRate,
} from '@/lib/rateMasterUtils';

/**
 * Preloads customer parties and item masters (packaging + description + rates) once on page load
 * so Add/Edit LR dropdowns & packaging auto-rates run instantaneously (0ms) with zero API delay.
 */
export function useBookingDropdownPreload(logisticId?: string) {
  const [preloadedParties, setPreloadedParties] = useState<PartySuggestion[]>([]);
  const [preloadedPackaging, setPreloadedPackaging] = useState<string[]>([]);
  const [preloadedPackagingRules, setPreloadedPackagingRules] = useState<PackagingDefaultRule[]>([]);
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
          setPreloadedPackagingRules(
            masters.packaging
              .filter((m: any) => m?.name?.trim())
              .map((m: any) => ({
                name: m.name.trim(),
                defaultRate: Number(m.defaultRate) || 0,
                rateBasis: normalizeRateBasis(m.rateBasis),
              }))
          );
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
        const existing = map.get(key);
        if (!existing) {
          map.set(key, item);
          changed = true;
        } else if (!existing.packagingRates && item.packagingRates) {
          map.set(key, { ...existing, packagingRates: item.packagingRates });
          changed = true;
        }
      }
      return changed ? Array.from(map.values()) : prev;
    });
  }, []);

  const packagingDefaultsMap = useMemo(() => {
    const map = new Map<string, PackagingDefaultRule>();
    for (const r of preloadedPackagingRules) {
      map.set(r.name.toLowerCase(), r);
    }
    return map;
  }, [preloadedPackagingRules]);

  const resolveItemRate = useCallback(
    (consignorName: string, packagingName: string) =>
      resolvePackagingRate({
        consignorName,
        packagingName,
        parties: preloadedParties,
        packagingDefaultsMap,
      }),
    [preloadedParties, packagingDefaultsMap]
  );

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
    packagingDefaultsMap,
    mergeRemoteParties,
    getPartyMatches,
    getMasterMatches,
    resolveItemRate,
  };
}
