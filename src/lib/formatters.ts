/**
 * Philippine Peso (PHP / ₱) Financial Formatters
 * Standardized currency presentation layer for Philippine business operations.
 */

export function formatPHP(amount: number, includeDecimals = true): string {
  if (isNaN(amount) || amount === null || amount === undefined) {
    return "₱0.00";
  }

  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    currencyDisplay: "narrowSymbol", // Ensures '₱' symbol
    minimumFractionDigits: includeDecimals ? 2 : 0,
    maximumFractionDigits: includeDecimals ? 2 : 0,
  }).format(amount);
}

export function formatCompactPHP(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) {
    return "₱0";
  }

  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";

  if (abs >= 1_000_000_000) {
    return `${sign}₱${(abs / 1_000_000_000).toFixed(1)}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}₱${(abs / 1_000_000).toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}₱${(abs / 1_000).toFixed(0)}k`;
  }
  return formatPHP(amount, false);
}
