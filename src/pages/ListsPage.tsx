import { useSyncExternalStore } from 'react';
import { Link, useNavigate } from 'react-router';

import {
  createGuestWantList,
  deleteGuestWantList,
  listGuestWantLists,
  subscribeGuestWantLists,
} from '../wantListStore/index.ts';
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
  const lists = useSyncExternalStore(subscribeLists, readListsSnapshot, () => []);

  return (
    <PageContainer className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>Lists</PageTitle>
        <Button
          type="button"
          variant="primary"
          onClick={() => {
            const created = createGuestWantList();
            navigate(`/lists/edit/${created.id}`);
          }}
        >
          New list
        </Button>
      </div>
      {lists.length === 0 ? (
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
                      if (deleteGuestWantList(list.id)) {
                        navigate('/lists');
                      }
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