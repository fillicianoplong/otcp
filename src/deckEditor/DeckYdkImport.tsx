import { useId, useRef } from 'react';

import { importYdk, type ExportCardLookup } from '../exportCodec/index.ts';
import type { DeckExportLists } from '../exportCodec/types.ts';
import { Button } from '../ui/Button.tsx';

export function DeckYdkImport({
  lookup,
  disabled,
  onImported,
  onRefused,
}: {
  lookup: ExportCardLookup;
  disabled?: boolean;
  onImported: (lists: DeckExportLists) => void;
  onRefused: (message: string) => void;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const openPicker = () => {
    if (disabled) return;
    inputRef.current?.click();
  };

  return (
    <>
      <Button type="button" disabled={disabled} onClick={openPicker}>
        Import YDK
      </Button>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept=".ydk,text/plain"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          void file.text().then((text) => {
            const result = importYdk(text, lookup);
            if (!result.ok) {
              onRefused(result.message);
              return;
            }
            onImported(result.lists);
          });
        }}
      />
    </>
  );
}