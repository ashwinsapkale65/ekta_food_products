export function formatINR(paise: number, symbol = '₹'): string {
  const safe = Number.isFinite(paise) ? paise : 0;
  const rupees = safe / 100;
  const hasDecimals = safe % 100 !== 0;
  return `${symbol}${rupees.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  })}`;
}

export function discountPercent(mrpPaise: number, salePaise: number): number {
  if (!mrpPaise || mrpPaise <= salePaise) return 0;
  return Math.round(((mrpPaise - salePaise) / mrpPaise) * 100);
}

export function rupeesToPaise(rupees: number | string): number {
  const n = typeof rupees === 'string' ? parseFloat(rupees) : rupees;
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100);
}

export function paiseToRupees(paise: number): string {
  return (paise / 100).toFixed(paise % 100 === 0 ? 0 : 2);
}

/**
 * Extract inclusive GST tax component from a tax-inclusive line total.
 * E.g. ₹105 inclusive of 5% GST (500 bps) -> tax = 105 - (105 / 1.05) = ₹5.
 */
export function extractInclusiveTaxPaise(inclusiveTotalPaise: number, taxRateBps: number): number {
  if (inclusiveTotalPaise <= 0 || taxRateBps <= 0) return 0;
  return Math.round((inclusiveTotalPaise * taxRateBps) / (10000 + taxRateBps));
}
