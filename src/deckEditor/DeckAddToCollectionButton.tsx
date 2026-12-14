import type { GuestDeckDraft } from '../deckStore/types.ts';
import {
  addOrIncrementCollectionItem,
  defaultPrintingFromCard,
} from '../collectionStore/index.ts';
import type { YugiohCard } from '../shared/schema/card.ts';
import { Button } from '../ui/Button.tsx';

type DeckAddToCollectionButtonProps = {
  draft: GuestDeckDraft;
  catalogById: ReadonlyMap<number, YugiohCard>;
};

function deckCardCounts(draft: GuestDeckDraft): Map<number, number> {
  const counts = new Map<number, number>();
  for (const id of [...draft.main, ...draft.extra, ...draft.side]) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

export function DeckAddToCollectionButton({ draft, catalogById }: DeckAddToCollectionButtonProps) {
  return (
    <Button
      type="button"
      variant="secondary"
      onClick={() => {
        for (const [cardId, quantity] of deckCardCounts(draft)) {
          const card = catalogById.get(cardId);
          if (!card) continue;
          const printing = defaultPrintingFromCard(card);
          addOrIncrementCollectionItem({
            cardId,
            setCode: printing.setCode,
            rarity: printing.rarity,
            quantity,
          });
        }
      }}
    >
      Add deck to collection
    </Button>
  );
}