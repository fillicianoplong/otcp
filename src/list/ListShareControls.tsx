import { useMemo, useState } from 'react';
import { Link } from 'react-router';

import { useAuth } from '../shared/auth';
import { createGuestListShare, revokeGuestListShare } from '../share/guestListShareStore.ts';
import { listShareRequiresAccountPath } from '../wantListStore/listShareGate.ts';
import { Button } from '../ui/Button.tsx';
import { copyTextToClipboard } from '../exportCodec/copyText.ts';

export function ListShareControls({ listId }: { listId: string }) {
  const { session } = useAuth();
  const signedIn = Boolean(session);
  const gate = listShareRequiresAccountPath(signedIn, listId);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const absoluteShareUrl = useMemo(() => {
    if (!shareUrl || typeof window === 'undefined') return null;
    const base = import.meta.env.BASE_URL || '/';
    const path = base.endsWith('/') ? `${base.slice(0, -1)}${shareUrl}` : `${base}${shareUrl}`;
    return `${window.location.origin}${path}`;
  }, [shareUrl]);

  if (gate) {
    return (
      <Link
        to={gate}
        className="inline-flex h-control items-center rounded-md border border-border bg-surface px-control-x text-sm font-medium text-heading"
      >
        Sign in to share
      </Link>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="secondary"
        onClick={() => {
          const created = createGuestListShare(listId);
          if (!created) {
            setMessage('Could not create a share link.');
            return;
          }
          setShareUrl(created.urlPath);
          setMessage('Share link created.');
        }}
      >
        Create share link
      </Button>
      {absoluteShareUrl ? (
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={async () => {
              const copied = await copyTextToClipboard(absoluteShareUrl);
              setMessage(copied ? 'Copied share link.' : 'Could not copy share link.');
            }}
          >
            Copy link
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              const token = shareUrl?.split('/').pop();
              if (token && revokeGuestListShare(token)) {
                setShareUrl(null);
                setMessage('Share link revoked.');
              }
            }}
          >
            Revoke link
          </Button>
        </>
      ) : null}
      {message ? (
        <p className="text-sm text-heading" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}