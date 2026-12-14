import { defaultPrintingFromCard } from '../collectionStore/index.ts';
import {
  addOrIncrementWantListItem,
  createGuestWantList,
  listGuestWantLists,
} from '../wantListStore/index.ts';
import type { YugiohCard } from '../shared/schema/card.ts';
import { Button } from '../ui/Button.tsx';
import type { DeckMissingEntry } from './deckOwnedMissing.ts';

type DeckAddMissingToListButtonProps = {
  missing: DeckMissingEntry[];
  catalogById: ReadonlyMap<number, YugiohCard>;
  listId?: string | null;
};

export function DeckAddMissingToListButton({
  missing,
  catalogById,
  listId,
}: DeckAddMissingToListButtonProps) {
  const totalMissing = missing.reduce((sum, entry) => sum + entry.missing, 0);
  if (totalMissing === 0) return null;

  return (
    <Button
      type="button"
      variant="secondary"
      onClick={() => {
        const targetListId =
          listId ?? listGuestWantLists()[0]?.id ?? createGuestWantList('Missing from deck').id;
        for (const entry of missing) {
          if (entry.missing <= 0) continue;
          const card = catalogById.get(entry.cardId);
          if (!card) continue;
          const printing = defaultPrintingFromCard(card);
          addOrIncrementWantListItem(targetListId, {
            cardId: entry.cardId,
            setCode: printing.setCode,
            rarity: printing.rarity,
            quantity: entry.missing,
          });
        }
      }}
    >
      Add missing to list ({totalMissing})
    </Button>
  );
}
