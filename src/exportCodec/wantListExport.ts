import type { DeckExportLists } from './types.ts';
import type { WantListItem } from '../wantListStore/types.ts';

export function wantListItemsToExportLists(items: readonly WantListItem[]): DeckExportLists {
  const main: number[] = [];
  for (const item of items) {
    if (item.acquiredAt) continue;
    for (let i = 0; i < item.quantity; i += 1) {
      main.push(item.cardId);
    }
  }
  return { main, extra: [], side: [], skillId: null };
}
