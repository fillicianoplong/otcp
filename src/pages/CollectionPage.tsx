import { CollectionBulkImport } from '../collection/CollectionBulkImport.tsx';
import { CollectionItemsTable } from '../collection/CollectionItemsTable.tsx';
import { PageContainer } from '../ui/PageContainer.tsx';
import { PageTitle } from '../ui/PageTitle.tsx';

export function CollectionPage() {
  return (
    <PageContainer className="flex flex-col gap-4">
      <PageTitle>Collection</PageTitle>
      <CollectionBulkImport />
      <CollectionItemsTable />
    </PageContainer>
  );
}
