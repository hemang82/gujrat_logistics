export type RateBasis = 'N' | 'W';
export type RateSource = 'client' | 'default' | 'manual';

export interface PackagingRateRule {
  packaging: string;
  rate: number;
  basis: RateBasis;
}

export interface PackagingDefaultRule {
  name: string;
  defaultRate: number;
  rateBasis: RateBasis;
}

export interface ResolvedItemRate {
  rate: number;
  basis: RateBasis | null;
  source: RateSource;
}

export function normalizeRateBasis(raw?: string | null): RateBasis {
  return String(raw || '').trim().toUpperCase() === 'W' ? 'W' : 'N';
}

export function sanitizePackagingRates(input: any): PackagingRateRule[] {
  if (!Array.isArray(input)) return [];
  const map = new Map<string, PackagingRateRule>();
  for (const row of input) {
    const packaging = String(row?.packaging || '').trim();
    const rateNum = Number(row?.rate);
    if (!packaging || isNaN(rateNum) || rateNum < 0) continue;
    map.set(packaging.toLowerCase(), {
      packaging,
      rate: rateNum,
      basis: normalizeRateBasis(row?.basis),
    });
  }
  return Array.from(map.values());
}

/**
 * 3-Level Fast Synchronous Rate Resolution:
 * 1. Client-specific custom packaging rate (if Consignor matches a Client with a rate > 0)
 * 2. Default Packaging Master rate (if Packaging has defaultRate > 0)
 * 3. Manual fallback (rate: 0, source: 'manual')
 */
export function resolvePackagingRate({
  consignorName,
  packagingName,
  parties,
  packagingDefaultsMap,
}: {
  consignorName?: string;
  packagingName?: string;
  parties: { name: string; packagingRates?: PackagingRateRule[] }[];
  packagingDefaultsMap: Map<string, PackagingDefaultRule>;
}): ResolvedItemRate {
  const pkgKey = (packagingName || '').trim().toLowerCase();
  if (!pkgKey) {
    return { rate: 0, basis: null, source: 'manual' };
  }

  const clientKey = (consignorName || '').trim().toLowerCase();
  if (clientKey) {
    const matchedParty = parties.find((p) => (p.name || '').trim().toLowerCase() === clientKey);
    const customRule = matchedParty?.packagingRates?.find(
      (r) => (r.packaging || '').trim().toLowerCase() === pkgKey && Number(r.rate) > 0
    );
    if (customRule) {
      return {
        rate: Number(customRule.rate),
        basis: normalizeRateBasis(customRule.basis),
        source: 'client',
      };
    }
  }

  const defaultRule = packagingDefaultsMap.get(pkgKey);
  if (defaultRule && Number(defaultRule.defaultRate) > 0) {
    return {
      rate: Number(defaultRule.defaultRate),
      basis: normalizeRateBasis(defaultRule.rateBasis),
      source: 'default',
    };
  }

  return { rate: 0, basis: null, source: 'manual' };
}

export interface ItemRowLike {
  packages: string;
  packaging: string;
  description: string;
  weight: string;
  nw: string;
  rate: string;
  amount: string;
}

export function computeRowAmount(
  row: Pick<ItemRowLike, 'packages' | 'weight' | 'rate' | 'nw'>
): string {
  const pkgs = parseInt(row.packages) || 0;
  const wt = parseFloat(row.weight) || 0;
  const rt = parseFloat(row.rate) || 0;
  const basis = (row.nw || 'N').toUpperCase();
  return (basis === 'W' ? wt * rt : pkgs * rt).toFixed(2);
}

export function applyResolvedRateToRow<T extends ItemRowLike>(
  row: T,
  packagingName: string,
  resolved: ResolvedItemRate,
  currentSource?: RateSource | null
): { row: T; source: RateSource } {
  if (resolved.source === 'client' || resolved.source === 'default') {
    const nextBasis = resolved.basis || (row.nw === 'W' ? 'W' : 'N');
    const nextRow: T = {
      ...row,
      packaging: packagingName,
      nw: nextBasis,
      rate: String(resolved.rate),
    };
    nextRow.amount = computeRowAmount(nextRow);
    return { row: nextRow, source: resolved.source };
  }

  const shouldResetAutoRate = currentSource === 'client' || currentSource === 'default';
  const nextRow: T = {
    ...row,
    packaging: packagingName,
    ...(shouldResetAutoRate ? { rate: '', amount: '' } : {}),
  };
  if (!shouldResetAutoRate && nextRow.rate) {
    nextRow.amount = computeRowAmount(nextRow);
  }
  return { row: nextRow, source: 'manual' };
}

