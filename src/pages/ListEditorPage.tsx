import { Navigate, useParams } from 'react-router';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { CardFinder } from '../cardFinder/CardFinder.tsx';
import { LIBRARY_GRID_COLUMNS, LIBRARY_SHEET_COLUMNS } from '../cardFinder/libraryGrid.ts';
import { emptyFilterState, type FilterState } from '../catalog/filterEngine.ts';
import { useCardCatalog } from '../catalog/useCardCatalog.ts';
import { useCollectionData } from '../collection/CollectionDataContext.tsx';
import { defaultPrintingFromCard } from '../collectionStore/index.ts';
import {
  CARD_FINDER_PANEL_WIDTH_CSS,
  DECK_EDITOR_SPLIT_MIN_PX,
} from '../deckEditor/deckEditorLayout.ts';
import type { FormatId } from '../format/formatCatalog.ts';
import { readFormatPreference, resolveFormatPreference } from '../format/formatPreference.ts';
import { useMinViewportWidth } from '../hooks/useMinViewportWidth.ts';
import { ListExportMenu } from '../list/ListExportMenu.tsx';
import { ListItemsTable } from '../list/ListItemsTable.tsx';
import { ListShareControls } from '../list/ListShareControls.tsx';
import { exportCardLookupFromCatalog } from '../exportCodec/deckListsFromDraft.ts';
import { ValueSummaryBar } from '../valueSummary/ValueSummaryBar.tsx';
import { valueLinesFromWantListItems } from '../valueSummary/wantListValueLines.ts';
import { useAuth } from '../shared/auth';
import { checkOffWantListItem } from '../wantListStore/checkOff.ts';
import {
  addOrIncrementWantListItem,
  getGuestWantList,
  removeOneWantListCardCopy,
  removeWantListItem,
  renameGuestWantList,
  subscribeGuestWantLists,
  wantListQuantityForCard,
} from '../wantListStore/index.ts';
import {
  addOrIncrementSavedWantListItem,
  checkOffSavedWantListItem,
  loadSavedWantList,
  removeOneSavedWantListCardCopy,
  removeSavedWantListItem,
  renameSavedWantList,
  updateSavedWantListItem,
} from '../wantListStore/savedWantListStore.ts';
import { updateWantListItem } from '../wantListStore/guestWantListStore.ts';
import type { GuestWantList, WantListItemUpdate } from '../wantListStore/types.ts';
import type { YugiohCard } from '../shared/schema/card.ts';
import { Button } from '../ui/Button.tsx';
import { Input } from '../ui/Input.tsx';
import { PageContainer } from '../ui/PageContainer.tsx';
import { PageTitle } from '../ui/PageTitle.tsx';

function defaultListFormatId(): FormatId {
  const resolved = resolveFormatPreference({
    urlParam: null,
    storedRaw: readFormatPreference(),
  });
  return resolved.formatId ?? 'advanced';
}

export function ListEditorPage() {
  const { listId } = useParams();
  const desktop = useMinViewportWidth(DECK_EDITOR_SPLIT_MIN_PX);
  const { state: catalogState } = useCardCatalog();
  const { session } = useAuth();
  const signedIn = Boolean(session);
  const { refresh: refreshCollection } = useCollectionData();
  const [formatId, setFormatId] = useState<FormatId>(() => defaultListFormatId());
  const [savedList, setSavedList] = useState<GuestWantList | null>(null);
  const [savedLoading, setSavedLoading] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [query, setQuery] = useState('');
  const [filterState, setFilterState] = useState<FilterState>(() => emptyFilterState());
  const [libraryOpen, setLibraryOpen] = useState(false);

  const reloadSaved = useCallback(async () => {
    if (!listId) return;
    setSavedLoading(true);
    const result = await loadSavedWantList(listId);
    if (result.ok) {
      setSavedList(result.list);
      setNameDraft(result.list.name);
    } else {
      setSavedList(null);
    }
    setSavedLoading(false);
  }, [listId]);

  useEffect(() => {
    if (!signedIn || !listId) return;
    queueMicrotask(() => {
      void reloadSaved();
    });
  }, [listId, reloadSaved, signedIn]);

  const guestList = useSyncExternalStore(
    (onStoreChange) => {
      if (signedIn || !listId) return () => {};
      return subscribeGuestWantLists(onStoreChange);
    },
    () => {
      if (signedIn || !listId) return null;
      return getGuestWantList(listId);
    },
    () => null,
  );

  const liveList = signedIn ? savedList : guestList;

  useEffect(() => {
    if (!liveList) return;
    queueMicrotask(() => {
      setNameDraft(liveList.name);
    });
  }, [liveList]);

  const setIndex = catalogState.status === 'ready' ? catalogState.setIndex : undefined;
  const exportLookup = useMemo(
    () =>
      catalogState.status === 'ready' ? exportCardLookupFromCatalog(catalogState.cards) : null,
    [catalogState],
  );
  const catalogById = useMemo(() => {
    if (catalogState.status !== 'ready') return new Map<number, YugiohCard>();
    return new Map(catalogState.cards.map((card) => [card.id, card] as const));
  }, [catalogState]);

  const valueLines = useMemo(
    () => (liveList ? valueLinesFromWantListItems(liveList.items, catalogById) : []),
    [liveList, catalogById],
  );
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'ok' | 'refuse';
    text: string;
  } | null>(null);

  if (!listId) {
    return <Navigate to="/lists" replace />;
  }

  if (signedIn ? savedLoading && !liveList : !liveList) {
    return (
      <PageContainer>
        <PageTitle>Loading list</PageTitle>
        <p className="text-sm text-text-2">Loading want list…</p>
      </PageContainer>
    );
  }

  if (!liveList) {
    return <Navigate to="/lists" replace />;
  }

  const commitName = () => {
    const trimmed = nameDraft.trim();
    if (!trimmed || trimmed === liveList.name) return;
    if (signedIn) {
      void renameSavedWantList(listId, trimmed).then(() => reloadSaved());
      return;
    }
    renameGuestWantList(listId, trimmed);
  };

  const handleAdd = (card: YugiohCard) => {
    const printing = defaultPrintingFromCard(card);
    if (signedIn) {
      void addOrIncrementSavedWantListItem(listId, {
        cardId: card.id,
        setCode: printing.setCode,
        rarity: printing.rarity,
      }).then(() => reloadSaved());
      return;
    }
    addOrIncrementWantListItem(listId, {
      cardId: card.id,
      setCode: printing.setCode,
      rarity: printing.rarity,
    });
  };

  const handleRemove = (card: YugiohCard) => {
    if (signedIn) {
      void removeOneSavedWantListCardCopy(listId, card.id).then(() => reloadSaved());
      return;
    }
    removeOneWantListCardCopy(listId, card.id);
  };

  const handleUpdateItem = async (itemId: string, patch: WantListItemUpdate) => {
    if (signedIn) {
      await updateSavedWantListItem(listId, itemId, patch);
      await reloadSaved();
      return;
    }
    updateWantListItem(listId, itemId, patch);
  };

  const handleRemoveItem = (itemId: string) => {
    if (signedIn) {
      void removeSavedWantListItem(listId, itemId).then(() => reloadSaved());
      return;
    }
    removeWantListItem(listId, itemId);
  };

  const handleCheckOff = async (
    itemId: string,
    options: { addToCollection: boolean; copyPurchasePrice: boolean },
  ) => {
    if (signedIn) {
      const result = await checkOffSavedWantListItem({
        listId,
        itemId,
        addToCollection: options.addToCollection,
        copyPurchasePrice: options.copyPurchasePrice,
      });
      if (result.ok) {
        await reloadSaved();
        if (options.addToCollection) {
          await refreshCollection();
        }
      }
      return;
    }
    checkOffWantListItem({
      listId,
      itemId,
      addToCollection: options.addToCollection,
      copyPurchasePrice: options.copyPurchasePrice,
    });
  };

  const finder = (
    <CardFinder
      formatId={formatId}
      setIndex={setIndex}
      query={query}
      onQueryChange={setQuery}
      filterState={filterState}
      onFilterStateChange={setFilterState}
      quantityForCard={(cardId) => wantListQuantityForCard(liveList, cardId)}
      onAdd={handleAdd}
      onRemove={handleRemove}
      dragEnabled={false}
      filtersInSheet={!desktop}
      onFormatChange={setFormatId}
      autoFocusSearch={libraryOpen}
      preferredColumns={desktop ? LIBRARY_GRID_COLUMNS : LIBRARY_SHEET_COLUMNS}
    />
  );

  return (
    <PageContainer className="flex flex-col gap-4">
      <form
        className="min-w-0"
        onSubmit={(event) => {
          event.preventDefault();
          commitName();
        }}
      >
        <PageTitle>
          <Input
            field="title"
            aria-label="List name"
            value={nameDraft}
            onChange={(event) => setNameDraft(event.target.value)}
            onBlur={commitName}
            className="w-full max-w-xl"
          />
        </PageTitle>
      </form>
      <div className="flex flex-wrap items-center gap-3">
        {!desktop ? (
          <Button type="button" variant="primary" onClick={() => setLibraryOpen(true)}>
            Add cards
          </Button>
        ) : null}
        {exportLookup && liveList ? (
          <ListExportMenu
            items={liveList.items}
            lookup={exportLookup}
            onStatus={(text, tone) => setStatusMessage({ text, tone })}
          />
        ) : null}
        <ListShareControls listId={listId} />
      </div>
      <ValueSummaryBar lines={valueLines} label="List value summary" />
      {statusMessage ? (
        <p
          className="text-sm text-heading"
          role={statusMessage.tone === 'refuse' ? 'alert' : 'status'}
        >
          {statusMessage.text}
        </p>
      ) : null}
      <div
        className={desktop ? 'grid items-start gap-4' : 'flex flex-col gap-4'}
        style={
          desktop
            ? { gridTemplateColumns: `${CARD_FINDER_PANEL_WIDTH_CSS} minmax(0, 1fr)` }
            : undefined
        }
      >
        {desktop ? (
          <div className="rounded-md border border-border bg-surface p-3">{finder}</div>
        ) : null}
        <ListItemsTable
          list={liveList}
          onRemoveItem={handleRemoveItem}
          onUpdateItem={handleUpdateItem}
          onCheckOff={handleCheckOff}
        />
      </div>
      {!desktop && libraryOpen ? (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-bg"
          role="dialog"
          aria-modal="true"
          aria-label="Add cards to list"
        >
          <div className="flex items-center justify-between border-b border-border px-3 py-2">
            <Button type="button" variant="secondary" onClick={() => setLibraryOpen(false)}>
              Done
            </Button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto p-3">{finder}</div>
        </div>
      ) : null}
    </PageContainer>
  );
}
