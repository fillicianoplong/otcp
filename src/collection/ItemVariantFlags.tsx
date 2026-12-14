import type { WantListItem } from '../wantListStore/types.ts';
import type { CollectionItem } from '../collectionStore/types.ts';

type VariantSource = Pick<
  WantListItem | CollectionItem,
  'variantEu' | 'variant1st' | 'variantFaded'
>;

type ItemVariantFlagsProps = {
  item: VariantSource;
  onChange: (patch: {
    variantEu?: boolean;
    variant1st?: boolean;
    variantFaded?: boolean;
  }) => void;
};

function Flag({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <label className="inline-flex items-center gap-1 text-xs text-text">
      <input type="checkbox" checked={checked} onChange={onToggle} />
      {label}
    </label>
  );
}

export function ItemVariantFlags({ item, onChange }: ItemVariantFlagsProps) {
  return (
    <span className="flex flex-wrap gap-2">
      <Flag
        checked={Boolean(item.variantEu)}
        label="EU"
        onToggle={() => onChange({ variantEu: !item.variantEu })}
      />
      <Flag
        checked={Boolean(item.variant1st)}
        label="1st"
        onToggle={() => onChange({ variant1st: !item.variant1st })}
      />
      <Flag
        checked={Boolean(item.variantFaded)}
        label="Faded"
        onToggle={() => onChange({ variantFaded: !item.variantFaded })}
      />
    </span>
  );
}

export function variantFlagsLabel(item: VariantSource): string {
  const parts: string[] = [];
  if (item.variantEu) parts.push('EU');
  if (item.variant1st) parts.push('1st');
  if (item.variantFaded) parts.push('Faded');
  return parts.length > 0 ? parts.join(', ') : '—';
}