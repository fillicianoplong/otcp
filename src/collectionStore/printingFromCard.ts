import type { YugiohCard } from '../shared/schema/card.ts';

export type CardPrinting = {
  setCode: string;
  rarity: string;
};

export function defaultPrintingFromCard(card: YugiohCard): CardPrinting {
  const first = card.sets[0];
  if (first) {
    return { setCode: first.setCode, rarity: first.setRarity };
  }
  return { setCode: 'UNKNOWN', rarity: 'Unknown' };
}

export function printingKey(setCode: string, rarity: string): string {
  return `${setCode}\u0000${rarity}`;
}
