import { useMemo, useState } from 'react';

import { useAuth } from '../shared/auth';
import { createGuestDeckShare, revokeGuestDeckShare } from '../share/guestDeckShareStore.ts';
import {
  createSavedDeckShareLink,
  revokeSavedShareLink,
} from '../share/savedShareStore.ts';
import { loadSavedDeck } from '../deckStore/savedDeckStore.ts';
import { Button } from '../ui/Button.tsx';
import { copyTextToClipboard } from '../exportCodec/copyText.ts';

export function DeckShareControls({ draftId }: { draftId: string }) {
  const { session } = useAuth();
  const signedIn = Boolean(session);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const absoluteShareUrl = useMemo(() => {
    if (!shareUrl || typeof window === 'undefined') return null;
    const base = import.meta.env.BASE_URL || '/';
    const path = base.endsWith('/') ? `${base.slice(0, -1)}${shareUrl}` : `${base}${shareUrl}`;
    return `${window.location.origin}${path}`;
  }, [shareUrl]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="secondary"
        disabled={busy}
        onClick={() => {
          void (async () => {
            setBusy(true);
            if (signedIn) {
              const exists = await loadSavedDeck(draftId);
              if (exists.ok) {
                const created = await createSavedDeckShareLink(draftId);
                if (!created.ok) {
                  setMessage(created.message);
                  setBusy(false);
                  return;
                }
                setShareUrl(created.urlPath);
                setMessage('Share link created.');
                setBusy(false);
                return;
              }
            }
            const created = createGuestDeckShare(draftId);
            if (!created) {
              setMessage('Could not create a share link.');
              setBusy(false);
              return;
            }
            setShareUrl(created.urlPath);
            setMessage('Share link created.');
            setBusy(false);
          })();
        }}
      >
        Create share link
      </Button>
      {absoluteShareUrl ? (
        <>
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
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
            disabled={busy}
            onClick={() => {
              void (async () => {
                const token = shareUrl?.split('/').pop();
                if (!token) return;
                setBusy(true);
                if (signedIn) {
                  const revoked = await revokeSavedShareLink(token);
                  if (revoked.ok) {
                    setShareUrl(null);
                    setMessage('Share link revoked.');
                  } else if (revokeGuestDeckShare(token)) {
                    setShareUrl(null);
                    setMessage('Share link revoked.');
                  } else {
                    setMessage(revoked.message);
                  }
                } else if (revokeGuestDeckShare(token)) {
                  setShareUrl(null);
                  setMessage('Share link revoked.');
                }
                setBusy(false);
              })();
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