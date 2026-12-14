import { useMemo } from 'react';

import { CollectionBulkImport } from '../collection/CollectionBulkImport.tsx';
import { CollectionItemsTable } from '../collection/CollectionItemsTable.tsx';
import { useCardCatalog } from '../catalog/useCardCatalog.ts';
import { DataTableResultCount } from '../dataTable/DataTableResultCount.tsx';
import { useCollectionData } from '../collection/CollectionDataContext.tsx';
import { ValueSummaryBar } from '../valueSummary/ValueSummaryBar.tsx';
import { valueLinesFromCollectionItems } from '../valueSummary/collectionValueLines.ts';
import type { YugiohCard } from '../shared/schema/card.ts';
import { PageContainer } from '../ui/PageContainer.tsx';
import { PageTitle } from '../ui/PageTitle.tsx';

export function CollectionPage() {
  const { items } = useCollectionData();
  const catalog = useCardCatalog();
  const lineCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const catalogById = useMemo(() => {
    if (catalog.state.status !== 'ready') return new Map<number, YugiohCard>();
    return new Map(catalog.state.cards.map((card) => [card.id, card] as const));
  }, [catalog.state]);
  const valueLines = useMemo(
    () => valueLinesFromCollectionItems(items, catalogById),
    [catalogById, items],
  );

  return (
    <PageContainer className="flex flex-col gap-4">
      <PageTitle>Collection</PageTitle>
      <ValueSummaryBar lines={valueLines} label="Collection value summary" />
      <DataTableResultCount count={lineCount} />
      <CollectionBulkImport />
      <CollectionItemsTable />
    </PageContainer>
  );
}
