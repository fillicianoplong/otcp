import { formatStorePrice } from '../prices/formatPrice.ts';

export type ValueLine = {
  quantity: number;
  marketUnit?: number;
  purchaseUnit?: number | null;
  myValueUnit?: number | null;
};

export type ValueTotals = {
  current: number;
  paid: number;
  profitLoss: number;
  pricedCount: number;
  totalRows: number;
};

export function computeValueTotals(lines: readonly ValueLine[]): ValueTotals {
  let current = 0;
  let paid = 0;
  let pricedMarket = 0;
  let pricedCount = 0;
  const totalRows = lines.length;

  for (const line of lines) {
    const market = line.marketUnit;
    const effective = line.myValueUnit ?? market;
    if (effective != null && effective > 0) {
      current += effective * line.quantity;
    }
    if (line.purchaseUnit != null && line.purchaseUnit > 0) {
      paid += line.purchaseUnit * line.quantity;
      pricedCount += 1;
      if (market != null && market > 0) {
        pricedMarket += market * line.quantity;
      } else if (effective != null && effective > 0) {
        pricedMarket += effective * line.quantity;
      }
    }
  }

  return {
    current,
    paid,
    profitLoss: pricedMarket - paid,
    pricedCount,
    totalRows,
  };
}

export function formatValueTotals(totals: ValueTotals): {
  currentLabel: string;
  paidLabel: string;
  profitLossLabel: string;
  pricedCountLabel: string;
} {
  return {
    currentLabel: formatStorePrice(totals.current, 'USD'),
    paidLabel: formatStorePrice(totals.paid, 'USD'),
    profitLossLabel: formatStorePrice(totals.profitLoss, 'USD'),
    pricedCountLabel: `${totals.pricedCount} of ${totals.totalRows} priced`,
  };
}
