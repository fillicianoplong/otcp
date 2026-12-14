import { useMemo } from 'react';

import { useCardCatalog } from '../catalog/useCardCatalog.ts';
import type { GuestDeckDraft } from '../deckStore/types.ts';
import type { YugiohCard } from '../shared/schema/card.ts';
import { formatDisplayName } from '../format/formatCatalog.ts';

function zoneLine(label: string, ids: readonly number[], byId: Map<number, YugiohCard>) {
  if (ids.length === 0) return null;
  const counts = new Map<number, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-heading">
        {label} <span className="font-normal text-text-2">({ids.length})</span>
      </h2>
      <ul className="divide-y divide-edge rounded-md border border-border">
        {[...counts.entries()].map(([cardId, qty]) => {
          const card = byId.get(cardId);
          const name = card?.name ?? `Card #${cardId}`;
          return (
            <li key={`${label}-${cardId}`} className="px-3 py-2 text-sm text-heading">
              {name}
              {qty > 1 ? <span className="text-text-2"> ×{qty}</span> : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function SharedDeckReadOnly({ deck }: { deck: GuestDeckDraft }) {
  const catalog = useCardCatalog();
  const byId = useMemo(() => {
    if (catalog.state.status !== 'ready') return new Map<number, YugiohCard>();
    return new Map(catalog.state.cards.map((card) => [card.id, card] as const));
  }, [catalog.state]);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-text-2">
        {formatDisplayName(deck.formatId)} · Shared deck (read only)
      </p>
      {zoneLine('Main', deck.main, byId)}
      {zoneLine('Extra', deck.extra, byId)}
      {zoneLine('Side', deck.side, byId)}
    </div>
  );
}
