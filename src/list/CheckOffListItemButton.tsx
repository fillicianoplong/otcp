import { Button } from '../ui/Button.tsx';

export function CheckOffListItemButton({
  cardName,
  hasPurchasePrice,
  onCheckOff,
}: {
  cardName: string;
  hasPurchasePrice: boolean;
  onCheckOff: (options: {
    addToCollection: boolean;
    copyPurchasePrice: boolean;
  }) => void | Promise<void>;
}) {
  return (
    <Button
      type="button"
      variant="secondary"
      aria-label={`Check off ${cardName}`}
      onClick={() => {
        void onCheckOff({
          addToCollection: true,
          copyPurchasePrice: hasPurchasePrice,
        });
      }}
    >
      Check off
    </Button>
  );
}
