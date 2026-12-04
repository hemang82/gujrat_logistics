/**
 * Global Currency & Number Formatter
 * Centralizes currency formatting across the entire application.
 * To change the currency format globally (e.g., symbol, locale, decimals),
 * simply update CURRENCY_CONFIG in this single file.
 */
export const CURRENCY_CONFIG = {
  symbol: '₹',
  locale: 'en-IN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
};

/**
 * Formats a numeric amount into Indian Currency format (e.g. ₹5,260).
 *
 * @param amount - Number or numeric string to format
 * @param options - Optional overrides for symbol visibility or decimal places
 * @returns Formatted currency string (e.g. '₹5,260')
 */
export function formatCurrency(
  amount: number | string | null | undefined,
  options?: {
    showSymbol?: boolean;
    decimals?: number;
  }
): string {
  const num = Number(amount);
  const safeNum = Number.isFinite(num) ? num : 0;

  const showSymbol = options?.showSymbol ?? true;
  const minDecimals =
    options?.decimals !== undefined ? options.decimals : CURRENCY_CONFIG.minimumFractionDigits;
  const maxDecimals =
    options?.decimals !== undefined ? options.decimals : CURRENCY_CONFIG.maximumFractionDigits;

  const formatted = safeNum.toLocaleString(CURRENCY_CONFIG.locale, {
    minimumFractionDigits: minDecimals,
    maximumFractionDigits: maxDecimals,
  });

  return showSymbol ? `${CURRENCY_CONFIG.symbol}${formatted}` : formatted;
}

/**
 * Formats a plain number in Indian locale without currency symbol (e.g. 5,260).
 */
export function formatNumber(value: number | string | null | undefined, decimals?: number): string {
  return formatCurrency(value, { showSymbol: false, decimals });
}

/**
 * Formats large currency values concisely for KPI cards (e.g. ₹1.2L, ₹5,260).
 */
export function formatCompactCurrency(val: number | string | null | undefined): string {
  const num = Number(val);
  const safeVal = Number.isFinite(num) ? num : 0;
  if (!safeVal || safeVal === 0) return `${CURRENCY_CONFIG.symbol}0`;

  const isNegative = safeVal < 0;
  const absVal = Math.abs(safeVal);
  const prefix = isNegative ? `-${CURRENCY_CONFIG.symbol}` : CURRENCY_CONFIG.symbol;

  if (absVal >= 10000000) return `${prefix}${(absVal / 10000000).toFixed(1)}Cr`;
  if (absVal >= 100000) return `${prefix}${(absVal / 100000).toFixed(1)}L`;
  if (absVal >= 10000) return `${prefix}${(absVal / 1000).toFixed(1)}K`;
  return `${prefix}${Math.round(absVal).toLocaleString(CURRENCY_CONFIG.locale)}`;
}

/**
 * Formats large counts concisely (e.g. 1.2L, 12.5K, 5,260).
 */
export function formatCompactNumber(val: number | string | null | undefined): string {
  const num = Number(val);
  const safeVal = Number.isFinite(num) ? num : 0;
  if (!safeVal || safeVal === 0) return '0';
  if (safeVal >= 100000) return `${(safeVal / 100000).toFixed(1)}L`;
  if (safeVal >= 10000) return `${(safeVal / 1000).toFixed(1)}K`;
  return safeVal.toLocaleString(CURRENCY_CONFIG.locale);
}

/**
 * Converts a numeric rupee amount into Indian English words (e.g. 6290 -> "Six Thousand Two Hundred and Ninety Rupees Only.").
 */
export function amountToWords(amount: number | string | null | undefined): string {
  const num = Math.round(Math.abs(Number(amount) || 0));
  if (num === 0) return 'Zero Rupees Only.';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (n: number): string => {
    if (n < 20) return ones[n];
    return `${tens[Math.floor(n / 10)]}${n % 10 ? ` ${ones[n % 10]}` : ''}`;
  };

  const threeDigits = (n: number): string => {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    if (!h) return twoDigits(rem);
    if (!rem) return `${ones[h]} Hundred`;
    return `${ones[h]} Hundred and ${twoDigits(rem)}`;
  };

  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const rest = num % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rest) parts.push(threeDigits(rest));

  return `${parts.join(' ')} Rupees Only.`;
}
