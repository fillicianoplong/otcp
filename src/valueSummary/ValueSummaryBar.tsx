import {
  computeValueTotals,
  formatValueTotals,
  type ValueLine,
} from './computeValueTotals.ts';

export function ValueSummaryBar({ lines, label }: { lines: readonly ValueLine[]; label: string }) {
  const totals = computeValueTotals(lines);
  const formatted = formatValueTotals(totals);

  return (
    <div
      className="flex flex-wrap gap-x-6 gap-y-2 rounded-md border border-border bg-surface p-4 text-sm"
      aria-label={label}
    >
      <p>
        <span className="text-text-2">Current </span>
        <span className="font-semibold tabular-nums text-heading">{formatted.currentLabel}</span>
      </p>
      <p>
        <span className="text-text-2">Paid </span>
        <span className="font-semibold tabular-nums text-heading">{formatted.paidLabel}</span>
      </p>
      <p>
        <span className="text-text-2">P/L </span>
        <span className="font-semibold tabular-nums text-heading">{formatted.profitLossLabel}</span>
      </p>
      <p className="text-text-2">{formatted.pricedCountLabel}</p>
    </div>
  );
}