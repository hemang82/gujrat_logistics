'use client';

/**
 * Live-First SWR Cache (`freshTime = 0`):
 * - Always fetches fresh live data from the server on every mount / param change.
 * - Immediately returns the last known snapshot (if any) for that exact URL so
 *   repeated navigation renders in 0ms without blank skeletons while live data arrives.
 * - Deduplicates in-flight requests (so Sidebar hover prefetch + immediate click share 1 request).
 */

interface CacheEntry<T = any> {
  data: T;
  updatedAt: number;
}

const dataCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<any>>();
const listeners = new Map<string, Set<() => void>>();

function notifyKey(key: string) {
  const subs = listeners.get(key);
  if (subs) {
    subs.forEach((cb) => cb());
  }
}

export function getCachedData<T = any>(key: string): T | undefined {
  return dataCache.get(key)?.data as T | undefined;
}

export function setCachedData<T = any>(key: string, data: T) {
  dataCache.set(key, { data, updatedAt: Date.now() });
  notifyKey(key);
}

/**
 * Fetch live data for `url`, deduplicating concurrent/hover-prefetched requests.
 * Always hits the network (`cache: 'no-store'`) unless an identical request is already in-flight.
 */
export async function fetchLive<T = any>(url: string): Promise<T> {
  const existing = inFlightRequests.get(url);
  if (existing) {
    return existing as Promise<T>;
  }

  const promise = fetch(url, { cache: 'no-store' })
    .then(async (res) => {
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || errBody.message || `Request failed (${res.status})`);
      }
      return res.json();
    })
    .then((json) => {
      setCachedData(url, json);
      return json as T;
    })
    .finally(() => {
      inFlightRequests.delete(url);
    });

  inFlightRequests.set(url, promise);
  return promise;
}

/**
 * Pre-warm a live API endpoint (e.g. on sidebar hover) so data is already in-flight or ready on click.
 * Uses a 2-second cooldown per URL to avoid spamming on rapid mouse movement.
 */
const lastPrefetchAt = new Map<string, number>();

export function prefetchLive(url: string) {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  const last = lastPrefetchAt.get(url) || 0;
  if (now - last < 2000 || inFlightRequests.has(url)) return;
  lastPrefetchAt.set(url, now);
  fetchLive(url).catch(() => {
    // Ignore background prefetch errors
  });
}

/**
 * Clear cached entries matching a prefix (e.g. after create/update/delete).
 */
export function invalidateLiveCache(prefix: string) {
  for (const key of Array.from(dataCache.keys())) {
    if (key.startsWith(prefix)) {
      dataCache.delete(key);
    }
  }
}
