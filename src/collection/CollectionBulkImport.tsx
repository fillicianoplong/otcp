import { useMemo, useState } from 'react';

import { exportCardLookupFromCatalog } from '../exportCodec/deckListsFromDraft.ts';
import {
  buildNameLookupFromExportLookup,
  parseCollectionPlainText,
} from '../exportCodec/parseCollectionPlainText.ts';
import { useCardCatalog } from '../catalog/useCardCatalog.ts';
import { defaultPrintingFromCard } from '../collectionStore/printingFromCard.ts';
import { useCollectionData } from './CollectionDataContext.tsx';
import { Button } from '../ui/Button.tsx';

export function CollectionBulkImport() {
  const { state } = useCardCatalog();
  const { addOrIncrement } = useCollectionData();
  const [text, setText] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const nameToId = useMemo(() => {
    if (state.status !== 'ready') return new Map<string, number>();
    const lookup = exportCardLookupFromCatalog(state.cards);
    const ids = state.cards.map((card) => card.id);
    return buildNameLookupFromExportLookup(lookup, ids);
  }, [state]);

  const byId = useMemo(() => {
    if (state.status !== 'ready') return new Map();
    return new Map(state.cards.map((card) => [card.id, card] as const));
  }, [state]);

  return (
    <div className="flex flex-col gap-2 rounded-md border border-border bg-surface p-3">
      <label className="flex flex-col gap-1 text-sm text-text">
        <span>Bulk import plain text</span>
        <textarea
          className="min-h-[6rem] rounded-md border border-border bg-bg px-2 py-2 text-sm text-heading"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={'2x Dark Magician\n1 Blue-Eyes White Dragon [LOB-001]'}
        />
      </label>
      <Button
        type="button"
        variant="secondary"
        onClick={() => {
          void (async () => {
            const parsed = parseCollectionPlainText(text, nameToId);
            if (!parsed.ok) {
              setMessage(parsed.errors.join(' '));
              return;
            }
            let count = 0;
            for (const line of parsed.lines) {
              const card = byId.get(line.cardId);
              if (!card) continue;
              const printing = defaultPrintingFromCard(card);
              await addOrIncrement({
                cardId: line.cardId,
                quantity: line.quantity,
                setCode: line.setCode ?? printing.setCode,
                rarity: printing.rarity,
              });
              count += 1;
            }
            setMessage(`Imported ${count} lines.`);
            setText('');
          })();
        }}
      >
        Import
      </Button>
      {message ? (
        <p className="text-sm text-heading" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
