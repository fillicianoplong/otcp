import type { ItemCondition } from '../collectionStore/types.ts';

export type WantListItem = {
  id: string;
  cardId: number;
  quantity: number;
  setCode: string;
  rarity: string;
  note?: string;
  purchasePrice?: number | null;
  condition?: ItemCondition | null;
  variantEu?: boolean;
  variant1st?: boolean;
  variantFaded?: boolean;
  myValue?: number | null;
  /** ISO timestamp when marked acquired (check-off). */
  acquiredAt?: string | null;
  updatedAt: string;
};

export type GuestWantList = {
  id: string;
  name: string;
  items: WantListItem[];
  updatedAt: string;
};

export type WantListItemInput = {
  cardId: number;
  quantity?: number;
  setCode: string;
  rarity: string;
  note?: string;
  purchasePrice?: number | null;
  condition?: ItemCondition | null;
};

export type WantListItemUpdate = {
  quantity?: number;
  note?: string | null;
  purchasePrice?: number | null;
  condition?: ItemCondition | null;
  variantEu?: boolean;
  variant1st?: boolean;
  variantFaded?: boolean;
  myValue?: number | null;
  acquiredAt?: string | null;
};
