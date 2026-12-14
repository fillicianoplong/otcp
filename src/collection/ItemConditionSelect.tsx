import type { ItemCondition } from '../collectionStore/types.ts';
import { collectionConditionLabel } from './collectionRowCells.ts';
import { focusRingClass, inputCompactClass } from '../ui/classes.ts';

const OPTIONS: readonly (ItemCondition | '')[] = ['', 'nm', 'lp', 'mp', 'hp', 'dmg'];

type ItemConditionSelectProps = {
  value: ItemCondition | null | undefined;
  label: string;
  onChange: (next: ItemCondition | null) => void;
};

export function ItemConditionSelect({ value, label, onChange }: ItemConditionSelectProps) {
  return (
    <select
      aria-label={label}
      className={`${inputCompactClass} max-w-[10rem] ${focusRingClass}`}
      value={value ?? ''}
      onChange={(event) => {
        const raw = event.target.value;
        onChange(raw === '' ? null : (raw as ItemCondition));
      }}
    >
      {OPTIONS.map((option) => (
        <option key={option || 'unset'} value={option}>
          {option === '' ? 'Unset' : collectionConditionLabel(option)}
        </option>
      ))}
    </select>
  );
}
