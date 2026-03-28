/**
 * Formatting utility functions
 * @module @boilerplate/shared-utils/format
 */

/**
 * Format a number as currency
 * @example
 * formatCurrency(1234.56) // '₺1.234,56' (Turkish Lira)
 * formatCurrency(1234.56, 'USD', 'en-US') // '$1,234.56'
 */
export function formatCurrency(amount: number, currency = 'TRY', locale = 'tr-TR'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(amount);
}

/**
 * Format a number with locale-specific formatting
 * @example
 * formatNumber(1234567.89) // '1.234.567,89' (Turkish locale)
 * formatNumber(1234567.89, 'en-US') // '1,234,567.89'
 */
export function formatNumber(
  value: number,
  locale = 'tr-TR',
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, options).format(value);
}

/**
 * Format bytes to human-readable string
 * @example
 * formatBytes(1024) // '1 KB'
 * formatBytes(1234567) // '1.18 MB'
 */
export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

/**
 * Format a percentage
 * @example
 * formatPercent(0.1234) // '%12,34' (Turkish locale)
 * formatPercent(0.1234, 'en-US') // '12.34%'
 */
export function formatPercent(value: number, locale = 'tr-TR', decimals = 2): string {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}
