import { ownedCountForCard } from '../collectionStore/index.ts';
import type { DeckCardLists } from './deckPlacement.ts';
import { allDeckIds } from '../exportCodec/sectionIds.ts';

export type DeckMissingEntry = {
  cardId: number;
  inDeck: number;
  owned: number;
  missing: number;
};

export function deckMissingEntries(
  lists: DeckCardLists,
  ownedCount: (cardId: number) => number = ownedCountForCard,
): DeckMissingEntry[] {
  const counts = new Map<number, number>();
  for (const id of allDeckIds({
    main: lists.main,
    extra: lists.extra,
    side: lists.side,
    skillId: lists.skillId ?? null,
  })) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const entries: DeckMissingEntry[] = [];
  for (const [cardId, inDeck] of counts) {
    const owned = ownedCount(cardId);
    const missing = Math.max(0, inDeck - owned);
    entries.push({ cardId, inDeck, owned, missing });
  }
  return entries.sort((a, b) => b.missing - a.missing);
}

export function ownedMissingCaption(owned: number, inDeck: number): string {
  const missing = Math.max(0, inDeck - owned);
  if (missing > 0) {
    return `Owned ${owned} · Missing ${missing}`;
  }
  return `Owned ${Math.min(owned, inDeck)}`;
}
