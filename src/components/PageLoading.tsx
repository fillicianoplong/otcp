import { PageContainer } from '../ui/PageContainer.tsx';

export function PageLoading() {
  return (
    <PageContainer>
      <p className="text-sm text-text-2" role="status">
        Loading…
      </p>
    </PageContainer>
  );
}
