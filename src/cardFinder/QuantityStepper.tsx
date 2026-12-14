import { Button } from '../ui/Button.tsx';

export function QuantityStepper({
  quantity,
  addLabel,
  removeLabel,
  onAdd,
  onRemove,
  cardName,
}: {
  quantity: number;
  addLabel: string;
  removeLabel: string;
  onAdd: () => void;
  onRemove: () => void;
  /** Used for the stepper group label when provided. */
  cardName?: string;
}) {
  return (
    <div
      className="ml-auto flex shrink-0 items-center"
      role="group"
      aria-label={cardName ? `Copies of ${cardName}` : 'Quantity'}
    >
      <Button variant="icon" aria-label={removeLabel} disabled={quantity <= 0} onClick={onRemove}>
        −
      </Button>
      <span className="w-8 text-center text-sm tabular-nums text-heading">{quantity}</span>
      <Button variant="icon" aria-label={addLabel} onClick={onAdd}>
        +
      </Button>
    </div>
  );
}
