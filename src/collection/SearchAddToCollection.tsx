import type { YugiohCard } from '../shared/schema/card.ts';
import { Button } from '../ui/Button.tsx';
import { useCollectionData } from './CollectionDataContext.tsx';
import { defaultPrintingFromCard } from '../collectionStore/index.ts';

type SearchAddToCollectionProps = {
  card: YugiohCard;
};

export function SearchAddToCollection({ card }: SearchAddToCollectionProps) {
  const { addOrIncrement } = useCollectionData();

  return (
    <Button
      type="button"
      variant="secondary"
      className="shrink-0 self-center"
      aria-label={`Add ${card.name} to collection`}
      title="Add to collection"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const printing = defaultPrintingFromCard(card);
        void addOrIncrement({
          cardId: card.id,
          setCode: printing.setCode,
          rarity: printing.rarity,
        });
      }}
    >
      +
    </Button>
  );
}
