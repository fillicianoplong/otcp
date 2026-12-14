import { checkOffWantListItem } from '../wantListStore/checkOff.ts';
import { Button } from '../ui/Button.tsx';

export function CheckOffListItemButton({
  listId,
  itemId,
  cardName,
  hasPurchasePrice,
}: {
  listId: string;
  itemId: string;
  cardName: string;
  hasPurchasePrice: boolean;
}) {
  return (
    <Button
      type="button"
      variant="secondary"
      aria-label={`Check off ${cardName}`}
      onClick={() => {
        checkOffWantListItem({
          listId,
          itemId,
          addToCollection: true,
          copyPurchasePrice: hasPurchasePrice,
        });
      }}
    >
      Check off
    </Button>
  );
}