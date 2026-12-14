import { Navigate, useParams } from 'react-router';
import { useEffect, useMemo, useState } from 'react';

import { CardFinder } from '../cardFinder/CardFinder.tsx';
import { LIBRARY_GRID_COLUMNS, LIBRARY_SHEET_COLUMNS } from '../cardFinder/libraryGrid.ts';
import { emptyFilterState, type FilterState } from '../catalog/filterEngine.ts';
import { useCardCatalog } from '../catalog/useCardCatalog.ts';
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
import {
  addOrIncrementWantListItem,
  getGuestWantList,
  removeOneWantListCardCopy,
  renameGuestWantList,
  subscribeGuestWantLists,
  wantListQuantityForCard,
} from '../wantListStore/index.ts';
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
  const [formatId, setFormatId] = useState<FormatId>(() => defaultListFormatId());
  const [list, setList] = useState(() => (listId ? getGuestWantList(listId) : null));
  const [nameDraft, setNameDraft] = useState(list?.name ?? '');
  const [query, setQuery] = useState('');
  const [filterState, setFilterState] = useState<FilterState>(() => emptyFilterState());
  const [libraryOpen, setLibraryOpen] = useState(false);

  useEffect(() => {
    if (!listId) return undefined;
    return subscribeGuestWantLists(() => {
      const next = getGuestWantList(listId);
      setList(next);
      if (next) setNameDraft(next.name);
    });
  }, [listId]);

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

  const liveList = listId ? getGuestWantList(listId) : null;
  const valueLines = useMemo(
    () => (liveList ? valueLinesFromWantListItems(liveList.items, catalogById) : []),
    [liveList, catalogById],
  );
  const [statusMessage, setStatusMessage] = useState<{ tone: 'ok' | 'refuse'; text: string } | null>(
    null,
  );

  if (!listId || !liveList) {
    return <Navigate to="/lists" replace />;
  }

  const commitName = () => {
    const trimmed = nameDraft.trim();
    if (!trimmed || trimmed === liveList.name) return;
    renameGuestWantList(listId, trimmed);
  };

  const handleAdd = (card: YugiohCard) => {
    const printing = defaultPrintingFromCard(card);
    addOrIncrementWantListItem(listId, {
      cardId: card.id,
      setCode: printing.setCode,
      rarity: printing.rarity,
    });
  };

  const handleRemove = (card: YugiohCard) => {
    removeOneWantListCardCopy(listId, card.id);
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
        {desktop ? <div className="rounded-md border border-border bg-surface p-3">{finder}</div> : null}
        <ListItemsTable listId={listId} />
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