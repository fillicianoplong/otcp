import { useEffect, useId, useState } from 'react';

import { formatStorePrice } from '../prices/formatPrice.ts';
import { parseUsdInput } from '../prices/parseUsdInput.ts';
import { Input } from '../ui/Input.tsx';

type EditableUsdCellProps = {
  value: number | null | undefined;
  label: string;
  onCommit: (next: number | null) => void | Promise<void>;
};

export function EditableUsdCell({ value, label, onCommit }: EditableUsdCellProps) {
  const inputId = useId();
  const [draft, setDraft] = useState(() => formatDraft(value));
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) {
      queueMicrotask(() => setDraft(formatDraft(value)));
    }
  }, [editing, value]);

  if (editing) {
    return (
      <Input
        id={inputId}
        field="compact"
        type="text"
        inputMode="decimal"
        aria-label={label}
        className="w-24 tabular-nums"
        value={draft}
        autoFocus
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          setEditing(false);
          const parsed = parseUsdInput(draft);
          if (parsed === value || (parsed == null && (value == null || value === undefined))) {
            return;
          }
          void onCommit(parsed);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.currentTarget.blur();
          }
          if (event.key === 'Escape') {
            setDraft(formatDraft(value));
            setEditing(false);
          }
        }}
      />
    );
  }

  return (
    <button
      type="button"
      className="tabular-nums text-left text-heading underline decoration-border underline-offset-2 hover:decoration-heading"
      aria-label={`${label}, ${formatStorePrice(value ?? undefined, 'USD')}`}
      onClick={() => setEditing(true)}
    >
      {formatStorePrice(value ?? undefined, 'USD')}
    </button>
  );
}

function formatDraft(value: number | null | undefined): string {
  if (value == null || value <= 0) return '';
  return String(value);
}
