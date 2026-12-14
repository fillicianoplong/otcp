import { CollectionBulkImport } from '../collection/CollectionBulkImport.tsx';
import { CollectionItemsTable } from '../collection/CollectionItemsTable.tsx';
import { DataTableResultCount } from '../dataTable/DataTableResultCount.tsx';
import { useCollectionData } from '../collection/CollectionDataContext.tsx';
import { PageContainer } from '../ui/PageContainer.tsx';
import { PageTitle } from '../ui/PageTitle.tsx';

export function CollectionPage() {
  const { items } = useCollectionData();
  const lineCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <PageContainer className="flex flex-col gap-4">
      <PageTitle>Collection</PageTitle>
      <DataTableResultCount count={lineCount} />
      <CollectionBulkImport />
      <CollectionItemsTable />
    </PageContainer>
  );
}
