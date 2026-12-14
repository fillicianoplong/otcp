import { useEffect, useId, useState } from 'react';

import { Input } from '../ui/Input.tsx';

type EditableNoteCellProps = {
  value: string | null | undefined;
  label: string;
  onCommit: (next: string | null) => void | Promise<void>;
};

export function EditableNoteCell({ value, label, onCommit }: EditableNoteCellProps) {
  const inputId = useId();
  const [draft, setDraft] = useState(value?.trim() ?? '');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) {
      queueMicrotask(() => setDraft(value?.trim() ?? ''));
    }
  }, [editing, value]);

  const display = value?.trim() ? value.trim() : '—';

  if (editing) {
    return (
      <Input
        id={inputId}
        field="compact"
        aria-label={label}
        className="min-w-[8rem]"
        value={draft}
        autoFocus
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          setEditing(false);
          const trimmed = draft.trim();
          const next = trimmed.length > 0 ? trimmed : null;
          const current = value?.trim() ? value.trim() : null;
          if (next === current) return;
          void onCommit(next);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
          if (event.key === 'Escape') {
            setDraft(value?.trim() ?? '');
            setEditing(false);
          }
        }}
      />
    );
  }

  return (
    <button
      type="button"
      className="max-w-[12rem] truncate text-left text-heading underline decoration-border underline-offset-2 hover:decoration-heading"
      aria-label={`${label}, ${display}`}
      onClick={() => setEditing(true)}
    >
      {display}
    </button>
  );
}
