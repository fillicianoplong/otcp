import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { useAuth } from '../shared/auth';
import {
  addOrIncrementCollectionItem as addGuestCollectionItem,
  listGuestCollectionItems,
  ownedCountForCard as guestOwnedCountForCard,
  subscribeGuestCollection,
  updateGuestCollectionItem,
} from '../collectionStore/guestCollectionStore.ts';
import type {
  CollectionItem,
  CollectionItemInput,
  CollectionItemUpdate,
} from '../collectionStore/types.ts';
import {
  addOrIncrementSavedCollectionItem,
  listSavedCollectionItems,
  updateSavedCollectionItem,
} from '../collectionStore/savedCollectionStore.ts';

type CollectionDataContextValue = {
  items: CollectionItem[];
  loading: boolean;
  refresh: () => Promise<void>;
  addOrIncrement: (input: CollectionItemInput) => Promise<void>;
  updateItem: (id: string, patch: CollectionItemUpdate) => Promise<void>;
  ownedCountForCard: (cardId: number) => number;
};

const CollectionDataContext = createContext<CollectionDataContextValue | null>(null);

export function CollectionDataProvider({ children }: { children: ReactNode }) {
  const { session, loading: authLoading } = useAuth();
  const signedIn = Boolean(session);
  const [guestRevision, setGuestRevision] = useState(0);
  const [remoteItems, setRemoteItems] = useState<CollectionItem[]>([]);
  const [remoteLoading, setRemoteLoading] = useState(false);

  useEffect(() => {
    if (signedIn) return undefined;
    return subscribeGuestCollection(() => {
      setGuestRevision((value) => value + 1);
    });
  }, [signedIn]);

  const refresh = useCallback(async () => {
    if (!signedIn) {
      setGuestRevision((value) => value + 1);
      return;
    }
    setRemoteLoading(true);
    const result = await listSavedCollectionItems();
    if (result.ok) {
      setRemoteItems(result.items);
    }
    setRemoteLoading(false);
  }, [signedIn]);

  useEffect(() => {
    if (authLoading) return;
    queueMicrotask(() => {
      void refresh();
    });
  }, [authLoading, refresh, signedIn]);

  const items = useMemo(() => {
    if (signedIn) {
      return remoteItems;
    }
    void guestRevision;
    return listGuestCollectionItems();
  }, [guestRevision, remoteItems, signedIn]);

  const addOrIncrement = useCallback(
    async (input: CollectionItemInput) => {
      if (signedIn) {
        const result = await addOrIncrementSavedCollectionItem(input);
        if (result.ok) {
          await refresh();
        }
        return;
      }
      addGuestCollectionItem(input);
    },
    [refresh, signedIn],
  );

  const updateItem = useCallback(
    async (id: string, patch: CollectionItemUpdate) => {
      if (signedIn) {
        const result = await updateSavedCollectionItem(id, patch);
        if (result.ok) {
          await refresh();
        }
        return;
      }
      updateGuestCollectionItem(id, patch);
    },
    [refresh, signedIn],
  );

  const ownedCountForCard = useCallback(
    (cardId: number) => {
      if (signedIn) {
        return items
          .filter((item) => item.cardId === cardId)
          .reduce((sum, item) => sum + item.quantity, 0);
      }
      return guestOwnedCountForCard(cardId);
    },
    [items, signedIn],
  );

  const value = useMemo(
    () => ({
      items,
      loading: authLoading || (signedIn && remoteLoading),
      refresh,
      addOrIncrement,
      updateItem,
      ownedCountForCard,
    }),
    [
      addOrIncrement,
      authLoading,
      items,
      ownedCountForCard,
      refresh,
      remoteLoading,
      signedIn,
      updateItem,
    ],
  );

  return <CollectionDataContext.Provider value={value}>{children}</CollectionDataContext.Provider>;
}

export function useCollectionData(): CollectionDataContextValue {
  const ctx = useContext(CollectionDataContext);
  if (!ctx) {
    throw new Error('useCollectionData must be used within CollectionDataProvider.');
  }
  return ctx;
}
