import { useCallback, useEffect, useSyncExternalStore, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { useAuth } from '../shared/auth';
import {
  createGuestWantList,
  deleteGuestWantList,
  listGuestWantLists,
  subscribeGuestWantLists,
} from '../wantListStore/index.ts';
import {
  createSavedWantList,
  deleteSavedWantList,
  listSavedWantLists,
} from '../wantListStore/savedWantListStore.ts';
import type { GuestWantList } from '../wantListStore/types.ts';
import { Button } from '../ui/Button.tsx';
import { PageContainer } from '../ui/PageContainer.tsx';
import { PageTitle } from '../ui/PageTitle.tsx';
import { linkedRowClass } from '../ui/classes.ts';

function subscribeLists(onStoreChange: () => void): () => void {
  return subscribeGuestWantLists(onStoreChange);
}

function readListsSnapshot() {
  return listGuestWantLists();
}

export function ListsPage() {
  const navigate = useNavigate();
  const { session, loading: authLoading } = useAuth();
  const signedIn = Boolean(session);
  const guestLists = useSyncExternalStore(subscribeLists, readListsSnapshot, () => []);
  const [savedLists, setSavedLists] = useState<GuestWantList[]>([]);
  const [savedLoading, setSavedLoading] = useState(false);

  const refreshSaved = useCallback(async () => {
    setSavedLoading(true);
    const result = await listSavedWantLists();
    if (result.ok) {
      setSavedLists(result.lists);
    }
    setSavedLoading(false);
  }, []);

  useEffect(() => {
    if (!signedIn) {
      return;
    }
    queueMicrotask(() => {
      void refreshSaved();
    });
  }, [refreshSaved, signedIn]);

  const lists = signedIn ? savedLists : guestLists;
  const loading = authLoading || (signedIn && savedLoading);

  return (
    <PageContainer className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>Lists</PageTitle>
        <Button
          type="button"
          variant="primary"
          disabled={loading}
          onClick={() => {
            void (async () => {
              if (signedIn) {
                const created = await createSavedWantList('Untitled list');
                if (created.ok) {
                  await refreshSaved();
                  navigate(`/lists/edit/${created.list.id}`);
                }
                return;
              }
              const created = createGuestWantList();
              navigate(`/lists/edit/${created.id}`);
            })();
          }}
        >
          New list
        </Button>
      </div>
      {loading ? (
        <p className="text-sm text-text-2">Loading lists…</p>
      ) : lists.length === 0 ? (
        <p className="text-sm text-text-2">No lists yet. Create one to start a want list.</p>
      ) : (
        <ul className="divide-y divide-edge rounded-md border border-border">
          {lists.map((list) => {
            const activeCount = list.items.filter((item) => !item.acquiredAt).length;
            return (
              <li key={list.id}>
                <div className="flex flex-wrap items-stretch gap-2">
                  <Link
                    to={`/lists/edit/${list.id}`}
                    className={`${linkedRowClass} min-w-0 flex-1`}
                  >
                    <span className="font-medium text-heading">{list.name}</span>
                    <span className="text-sm text-text-2">
                      {activeCount} {activeCount === 1 ? 'entry' : 'entries'}
                    </span>
                  </Link>
                  <Button
                    type="button"
                    variant="secondary"
                    className="m-2 shrink-0"
                    aria-label={`Delete ${list.name}`}
                    onClick={() => {
                      void (async () => {
                        if (signedIn) {
                          const deleted = await deleteSavedWantList(list.id);
                          if (deleted.ok) {
                            await refreshSaved();
                            navigate('/lists');
                          }
                          return;
                        }
                        if (deleteGuestWantList(list.id)) {
                          navigate('/lists');
                        }
                      })();
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </PageContainer>
  );
}
