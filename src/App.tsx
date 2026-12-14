import { BrowserRouter } from 'react-router';
import { CardCatalogProvider } from './catalog';
import { CollectionDataProvider } from './collection/CollectionDataContext.tsx';
import { AuthProvider } from './shared/auth';
import { AppRoutes } from './AppRoutes.tsx';

export function App() {
  return (
    <BrowserRouter basename="/otcp">
      <AuthProvider>
        <CollectionDataProvider>
          <CardCatalogProvider>
            <AppRoutes />
          </CardCatalogProvider>
        </CollectionDataProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
