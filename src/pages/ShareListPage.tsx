import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';

import { buildSearchCardDetailPath } from '../catalog/searchCardLinks.ts';
import { useCardCatalog } from '../catalog/useCardCatalog.ts';
import { formatStorePrice } from '../prices/formatPrice.ts';
import { openShareByToken } from '../share/openShareClient.ts';
import { readGuestListShare } from '../share/guestListShareStore.ts';
import type { GuestWantList } from '../wantListStore/types.ts';
import type { YugiohCard } from '../shared/schema/card.ts';
import { PageContainer } from '../ui/PageContainer.tsx';
import { PageTitle } from '../ui/PageTitle.tsx';

function SharedListItemsReadOnly({ list }: { list: GuestWantList }) {
  const catalog = useCardCatalog();
  const byId = useMemo(() => {
    if (catalog.state.status !== 'ready') return new Map<number, YugiohCard>();
    return new Map(catalog.state.cards.map((card) => [card.id, card] as const));
  }, [catalog.state]);

  const items = list.items.filter((item) => !item.acquiredAt);

  if (items.length === 0) {
    return <p className="text-sm text-text-2">This list has no active entries.</p>;
  }

  return (
    <ul className="divide-y divide-edge rounded-md border border-border">
      {items.map((item) => {
        const card = byId.get(item.cardId);
        const name = card?.name ?? `Card #${item.cardId}`;
        const market = card?.prices?.tcgplayer;
        return (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <Link
              to={buildSearchCardDetailPath(item.cardId, {})}
              className="font-medium text-heading"
            >
              {name}
            </Link>
            <span className="text-sm tabular-nums text-text-2">
              ×{item.quantity} · {item.setCode} · {formatStorePrice(market, 'USD')}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Read-only want list opened from a share token (guest snapshot or Supabase link). */
export function ShareListPage() {
  const { token } = useParams();
  const guestList = token ? readGuestListShare(token) : null;
  const [remoteList, setRemoteList] = useState<GuestWantList | null | 'loading'>(
    () => (token && !guestList ? 'loading' : null),
  );

  useEffect(() => {
    if (!token || guestList) {
      return;
    }
    let cancelled = false;
    queueMicrotask(() => {
      void openShareByToken(token).then((payload) => {
        if (cancelled) return;
        if (payload?.targetKind === 'want_list') {
          setRemoteList(payload.list);
        } else {
          setRemoteList(null);
        }
      });
    });
    return () => {
      cancelled = true;
    };
  }, [guestList, token]);

  if (!token) {
    return (
      <PageContainer>
        <PageTitle>Share not found</PageTitle>
        <p className="text-sm text-text-2">This share link is invalid or has been revoked.</p>
      </PageContainer>
    );
  }

  const list = guestList ?? (remoteList === 'loading' ? undefined : remoteList);

  if (list === null) {
    return (
      <PageContainer>
        <PageTitle>Share not found</PageTitle>
        <p className="text-sm text-text-2">This share link is invalid or has been revoked.</p>
      </PageContainer>
    );
  }

  if (list === undefined) {
    return (
      <PageContainer>
        <PageTitle>Loading share</PageTitle>
        <p className="text-sm text-text-2">Opening shared list…</p>
      </PageContainer>
    );
  }

  return (
    <PageContainer className="flex flex-col gap-4">
      <PageTitle>{list.name}</PageTitle>
      <p className="text-sm text-text-2">Shared want list (read only)</p>
      <SharedListItemsReadOnly list={list} />
    </PageContainer>
  );
}