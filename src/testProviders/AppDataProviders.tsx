import type { ReactNode } from 'react';

import { CardCatalogProvider } from '../catalog/CardCatalogProvider.tsx';
import { CollectionDataProvider } from '../collection/CollectionDataContext.tsx';
import { AuthProvider } from '../shared/auth/authContextState.tsx';

/** Providers needed by pages that touch collection state in tests. */
export function AppDataProviders({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <CollectionDataProvider>
        <CardCatalogProvider>{children}</CardCatalogProvider>
      </CollectionDataProvider>
    </AuthProvider>
  );
}
