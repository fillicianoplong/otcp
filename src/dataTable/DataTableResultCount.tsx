import { formatCatalogResultCount } from '../catalog/formatCardCount.ts';

/** Shared count line above Search, Lists, and Collection tables (card count only). */
export function DataTableResultCount({ count }: { count: number }) {
  return (
    <p className="text-sm text-text-2" aria-live="polite">
      {formatCatalogResultCount(count)}
    </p>
  );
}
