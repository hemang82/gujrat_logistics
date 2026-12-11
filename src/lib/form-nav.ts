/**
 * Advances focus to the next visible, enabled input/select/textarea inside #booking-form or #edit-booking-form.
 * Used after keyboard Enter selection in ERP dropdowns and form-level Enter navigation.
 */
export function advanceToNextField(target: HTMLElement | null) {
  if (!target) return;
  const form = target.closest('#booking-form, #edit-booking-form') as HTMLFormElement | null;
  if (!form) return;

  const focusables = Array.from(
    form.querySelectorAll<HTMLElement>(
      'input:not([disabled]):not([type="hidden"]):not([tabindex="-1"]), select:not([disabled]), textarea:not([disabled])'
    )
  ).filter((el) => el.offsetParent !== null);

  const idx = focusables.indexOf(target);
  if (idx >= 0 && idx < focusables.length - 1) {
    const next = focusables[idx + 1];
    next.focus();
    if (next instanceof HTMLInputElement) {
      next.select();
    }
  }
}

/**
 * Ranks string suggestions instantaneously in memory: prefix (startsWith) matches first,
 * followed by substring matches, preserving natural usage/frequency order inside each bucket.
 */
export function filterAndRankStrings(items: string[], query: string, limit = 25): string[] {
  const q = (query || '').trim().toLowerCase();
  if (!q) return items.slice(0, limit);

  const prefix: string[] = [];
  const contains: string[] = [];
  for (const item of items) {
    const lower = item.toLowerCase();
    if (lower.startsWith(q)) {
      prefix.push(item);
    } else if (lower.includes(q)) {
      contains.push(item);
    }
  }
  return [...prefix, ...contains].slice(0, limit);
}

/**
 * Ranks option objects ({ value, label }) with prefix matches first.
 */
export function filterAndRankOptions<T extends { label: string }>(options: T[], query: string): T[] {
  const q = (query || '').trim().toLowerCase();
  if (!q) return options;

  const prefix: T[] = [];
  const contains: T[] = [];
  for (const opt of options) {
    const lower = opt.label.toLowerCase();
    if (lower.startsWith(q)) {
      prefix.push(opt);
    } else if (lower.includes(q)) {
      contains.push(opt);
    }
  }
  return [...prefix, ...contains];
}

import type { PackagingRateRule } from './rateMasterUtils';

export interface PartySuggestion {
  name: string;
  phone: string;
  gst: string;
  packagingRates?: PackagingRateRule[];
}

/**
 * Ranks preloaded party suggestions instantaneously in memory (name prefix -> name contains -> GST/phone match).
 */
export function filterAndRankParties(parties: PartySuggestion[], query: string, limit = 15): PartySuggestion[] {
  const q = (query || '').trim().toLowerCase();
  if (!q) return parties.slice(0, limit);

  const prefix: PartySuggestion[] = [];
  const contains: PartySuggestion[] = [];
  for (const party of parties) {
    const nameLower = party.name.toLowerCase();
    if (nameLower.startsWith(q)) {
      prefix.push(party);
    } else if (nameLower.includes(q) || (party.gst && party.gst.toLowerCase().includes(q)) || (party.phone && party.phone.includes(q))) {
      contains.push(party);
    }
  }
  return [...prefix, ...contains].slice(0, limit);
}

/**
 * Formats branch dropdown options, disambiguates duplicate branch names using their branch code,
 * and ensures no identical labels appear twice in the list.
 */
export function formatBranchOptions(branches: { _id: string; name: string; code?: string }[]) {
  const counts = new Map<string, number>();
  for (const b of branches) {
    const key = (b.name || '').trim().toLowerCase();
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const seenLabels = new Set<string>();
  const options: { value: string; label: string; code: string }[] = [];
  for (const b of branches) {
    const key = (b.name || '').trim().toLowerCase();
    const isDup = (counts.get(key) || 0) > 1;
    const label = (isDup && b.code ? `${b.name} (${b.code})` : b.name || '').trim();
    const labelKey = label.toLowerCase();
    if (!label || seenLabels.has(labelKey)) continue;
    seenLabels.add(labelKey);
    options.push({ value: b._id, label, code: b.code || '' });
  }
  return options;
}

