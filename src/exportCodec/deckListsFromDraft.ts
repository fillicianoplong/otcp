import type { GuestDeckDraft } from '../deckStore/types.ts';
import type { DeckExportLists } from './types.ts';
import type { YugiohCard } from '../shared/schema/card.ts';
import type { ExportCardLookup } from './types.ts';

export function deckExportListsFromDraft(draft: GuestDeckDraft): DeckExportLists {
  return {
    main: draft.main,
    extra: draft.extra,
    side: draft.side,
    skillId: draft.skillId ?? null,
  };
}

export function exportCardLookupFromCatalog(cards: readonly YugiohCard[]): ExportCardLookup {
  const byId = new Map(cards.map((card) => [card.id, card]));
  return (id) => {
    const card = byId.get(id);
    if (!card) return undefined;
    return { name: card.name, type: card.type };
  };
}
