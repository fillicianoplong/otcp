import { useState } from 'react';

import { useCollectionData } from './CollectionDataContext.tsx';
import { defaultPrintingFromCard } from '../collectionStore/index.ts';
import type { YugiohCard } from '../shared/schema/card.ts';
import { Button } from '../ui/Button.tsx';

export function AddToCollectionButton({
  card,
  setCode,
  rarity,
  label = 'Add to collection',
}: {
  card: YugiohCard;
  setCode?: string;
  rarity?: string;
  label?: string;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const { addOrIncrement } = useCollectionData();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        onClick={() => {
          const printing = setCode && rarity ? { setCode, rarity } : defaultPrintingFromCard(card);
          void addOrIncrement({
            cardId: card.id,
            setCode: printing.setCode,
            rarity: printing.rarity,
            quantity: 1,
          }).then(() => {
            setMessage(`Added one ${card.name} to your collection.`);
          });
        }}
      >
        {label}
      </Button>
      {message ? (
        <p className="text-sm text-heading" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
