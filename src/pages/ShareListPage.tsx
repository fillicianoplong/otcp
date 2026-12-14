import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';

import { buildSearchCardDetailPath } from '../catalog/searchCardLinks.ts';
import { useCardCatalog } from '../catalog/useCardCatalog.ts';
import { formatStorePrice } from '../prices/formatPrice.ts';
import { openShareByToken } from '../share/openShareClient.ts';
import { readGuestDeckShare } from '../share/guestDeckShareStore.ts';
import { readGuestListShare } from '../share/guestListShareStore.ts';
import { sharedDeckFromOpenPayload } from '../share/parseSharedDeck.ts';
import { SharedDeckReadOnly } from '../share/SharedDeckReadOnly.tsx';
import type { GuestDeckDraft } from '../deckStore/types.ts';
import type { GuestWantList } from '../wantListStore/types.ts';
import type { YugiohCard } from '../shared/schema/card.ts';
import { PageContainer } from '../ui/PageContainer.tsx';
import { PageTitle } from '../ui/PageTitle.tsx';

type SharePayload =
  | { kind: 'want_list'; list: GuestWantList }
  | { kind: 'deck'; deck: GuestDeckDraft }
  | null
  | 'loading';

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

function resolveGuestShare(token: string): SharePayload {
  const list = readGuestListShare(token);
  if (list) return { kind: 'want_list', list };
  const deck = readGuestDeckShare(token);
  if (deck) return { kind: 'deck', deck };
  return 'loading';
}

/** Read-only want list or deck opened from a share token (guest snapshot or Supabase link). */
export function ShareListPage() {
  const { token } = useParams();
  const [payload, setPayload] = useState<SharePayload>(() =>
    token ? resolveGuestShare(token) : null,
  );

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'referrer';
    meta.content = 'no-referrer';
    document.head.appendChild(meta);
    return () => {
      meta.remove();
    };
  }, []);

  useEffect(() => {
    if (!token) {
      queueMicrotask(() => setPayload(null));
      return;
    }
    const guest = resolveGuestShare(token);
    if (guest !== 'loading') {
      queueMicrotask(() => setPayload(guest));
      return;
    }
    let cancelled = false;
    queueMicrotask(() => {
      void openShareByToken(token).then((remote) => {
        if (cancelled) return;
        if (!remote) {
          setPayload(null);
          return;
        }
        if (remote.targetKind === 'want_list') {
          setPayload({ kind: 'want_list', list: remote.list });
          return;
        }
        const deck = sharedDeckFromOpenPayload(remote.deck);
        setPayload(deck ? { kind: 'deck', deck } : null);
      });
    });
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (!token) {
    return (
      <PageContainer>
        <PageTitle>Share not found</PageTitle>
        <p className="text-sm text-text-2">This share link is invalid or has been revoked.</p>
      </PageContainer>
    );
  }

  if (payload === null) {
    return (
      <PageContainer>
        <PageTitle>Share not found</PageTitle>
        <p className="text-sm text-text-2">This share link is invalid or has been revoked.</p>
      </PageContainer>
    );
  }

  if (payload === 'loading') {
    return (
      <PageContainer>
        <PageTitle>Loading share</PageTitle>
        <p className="text-sm text-text-2">Opening shared link…</p>
      </PageContainer>
    );
  }

  if (payload.kind === 'deck') {
    return (
      <PageContainer className="flex flex-col gap-4">
        <PageTitle>{payload.deck.name}</PageTitle>
        <SharedDeckReadOnly deck={payload.deck} />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="flex flex-col gap-4">
      <PageTitle>{payload.list.name}</PageTitle>
      <p className="text-sm text-text-2">Shared want list (read only)</p>
      <SharedListItemsReadOnly list={payload.list} />
    </PageContainer>
  );
}
