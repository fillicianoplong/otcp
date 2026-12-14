import { describe, expect, it } from 'vitest';

import { computeValueTotals } from '../../src/valueSummary/computeValueTotals.ts';

describe('value summary totals', () => {
  it('sums current and paid with profit loss over priced rows', () => {
    const totals = computeValueTotals([
      { quantity: 2, marketUnit: 5, purchaseUnit: 4 },
      { quantity: 1, marketUnit: 10, purchaseUnit: null },
    ]);
    expect(totals.current).toBe(20);
    expect(totals.paid).toBe(8);
    expect(totals.profitLoss).toBe(2);
    expect(totals.pricedCount).toBe(1);
  });

  it('uses my value for current totals when set', () => {
    const totals = computeValueTotals([
      { quantity: 2, marketUnit: 4, purchaseUnit: 3, myValueUnit: 10 },
    ]);
    expect(totals.current).toBe(20);
    expect(totals.profitLoss).toBe(2);
  });
});
