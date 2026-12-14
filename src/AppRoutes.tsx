import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';

import { AppShell } from './components/AppShell';
import { PageLoading } from './components/PageLoading.tsx';

const SearchPage = lazy(async () => {
  const module = await import('./pages/SearchPage');
  return { default: module.SearchPage };
});
const CardDetailPage = lazy(async () => {
  const module = await import('./pages/CardDetailPage');
  return { default: module.CardDetailPage };
});
const FormatsPage = lazy(async () => {
  const module = await import('./pages/FormatsPage');
  return { default: module.FormatsPage };
});
const FormatDetailPage = lazy(async () => {
  const module = await import('./pages/FormatDetailPage.tsx');
  return { default: module.FormatDetailPage };
});
const DecksPage = lazy(async () => {
  const module = await import('./pages/DecksPage');
  return { default: module.DecksPage };
});
const DeckEditorPage = lazy(async () => {
  const module = await import('./pages/DeckEditorPage');
  return { default: module.DeckEditorPage };
});
const CollectionPage = lazy(async () => {
  const module = await import('./pages/CollectionPage');
  return { default: module.CollectionPage };
});
const ListsPage = lazy(async () => {
  const module = await import('./pages/ListsPage');
  return { default: module.ListsPage };
});
const ListEditorPage = lazy(async () => {
  const module = await import('./pages/ListEditorPage.tsx');
  return { default: module.ListEditorPage };
});
const AboutPage = lazy(async () => {
  const module = await import('./pages/AboutPage');
  return { default: module.AboutPage };
});
const NoticesPage = lazy(async () => {
  const module = await import('./pages/NoticesPage.tsx');
  return { default: module.NoticesPage };
});
const StyleGuidePage = lazy(async () => {
  const module = await import('./pages/StyleGuidePage');
  return { default: module.StyleGuidePage };
});
const AccountPage = lazy(async () => {
  const module = await import('./pages/AccountPage');
  return { default: module.AccountPage };
});
const ShareListPage = lazy(async () => {
  const module = await import('./pages/ShareListPage.tsx');
  return { default: module.ShareListPage };
});
const NotFoundPage = lazy(async () => {
  const module = await import('./pages/NotFoundPage');
  return { default: module.NotFoundPage };
});
const BanlistDateRedirect = lazy(async () => {
  const module = await import('./pages/BanlistDateRedirect.tsx');
  return { default: module.BanlistDateRedirect };
});

export function AppRoutes() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/search" replace />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="search/card/:id" element={<CardDetailPage />} />
          <Route path="formats" element={<FormatsPage />} />
          <Route path="formats/:formatId" element={<FormatDetailPage />} />
          <Route path="banlists" element={<Navigate to="/formats" replace />} />
          <Route path="banlists/:effectiveDate" element={<BanlistDateRedirect />} />
          <Route path="decks" element={<DecksPage />} />
          <Route path="decks/edit/:draftId" element={<DeckEditorPage />} />
          <Route path="collection" element={<CollectionPage />} />
          <Route path="lists" element={<ListsPage />} />
          <Route path="lists/edit/:listId" element={<ListEditorPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="notices" element={<NoticesPage />} />
          <Route path="styleguide" element={<StyleGuidePage />} />
          <Route path="account" element={<AccountPage />} />
          <Route path="share/:token" element={<ShareListPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
