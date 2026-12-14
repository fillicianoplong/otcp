export type ItemCondition = 'nm' | 'lp' | 'mp' | 'hp' | 'dmg';

export type CollectionItem = {
  id: string;
  cardId: number;
  quantity: number;
  setCode: string;
  rarity: string;
  purchasePrice?: number | null;
  condition?: ItemCondition | null;
  variantEu?: boolean;
  variant1st?: boolean;
  variantFaded?: boolean;
  myValue?: number | null;
  note?: string;
  updatedAt: string;
};

export type CollectionItemInput = {
  cardId: number;
  quantity?: number;
  setCode: string;
  rarity: string;
  purchasePrice?: number | null;
  condition?: ItemCondition | null;
  variantEu?: boolean;
  variant1st?: boolean;
  variantFaded?: boolean;
  myValue?: number | null;
  note?: string;
};

export type CollectionItemUpdate = {
  quantity?: number;
  purchasePrice?: number | null;
  condition?: ItemCondition | null;
  variantEu?: boolean;
  variant1st?: boolean;
  variantFaded?: boolean;
  myValue?: number | null;
  note?: string | null;
};
