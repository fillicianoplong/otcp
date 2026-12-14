import { useId, useRef } from 'react';

import { importYdk, type ExportCardLookup } from '../exportCodec/index.ts';
import type { DeckExportLists } from '../exportCodec/types.ts';
import { Button } from '../ui/Button.tsx';

function readFileUtf8(file: File): Promise<string> {
  if (typeof file.text === 'function') {
    return file.text();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the file.'));
    reader.readAsText(file);
  });
}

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
          void readFileUtf8(file)
            .then((text) => {
              const result = importYdk(text, lookup);
              if (!result.ok) {
                onRefused(result.message);
                return;
              }
              onImported(result.lists);
            })
            .catch(() => onRefused('Could not read the file.'));
        }}
      />
    </>
  );
}
