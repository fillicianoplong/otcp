import type { SupabaseClient } from '@supabase/supabase-js';

import type { DeckStoreResult } from '../deckStore/outcomes.ts';
import { getSupabaseClient } from '../shared/supabase/client.ts';

function resolveClient(clientOverride?: SupabaseClient | null): SupabaseClient | null {
  if (clientOverride !== undefined) {
    return clientOverride;
  }
  return getSupabaseClient();
}

function unauthorized(): DeckStoreResult<never> {
  return {
    ok: false,
    code: 'unauthorized',
    message: 'Sign in to share.',
    retryable: false,
  };
}

function storeError(message: string, retryable = true): DeckStoreResult<never> {
  return { ok: false, code: 'error', message, retryable };
}

export async function createSavedWantListShareLink(
  listId: string,
  clientOverride?: SupabaseClient | null,
): Promise<DeckStoreResult<{ token: string; urlPath: string }>> {
  const client = resolveClient(clientOverride);
  if (!client) return unauthorized();

  try {
    const { data, error } = await client.rpc('create_share_link', {
      p_target_kind: 'want_list',
      p_target_id: listId,
    });

    if (error || typeof data !== 'string' || data.length < 32) {
      return storeError(error?.message || 'Could not create share link.');
    }

    return { ok: true, token: data, urlPath: `/share/${data}` };
  } catch {
    return storeError('Could not create share link.');
  }
}

export async function createSavedDeckShareLink(
  deckId: string,
  clientOverride?: SupabaseClient | null,
): Promise<DeckStoreResult<{ token: string; urlPath: string }>> {
  const client = resolveClient(clientOverride);
  if (!client) return unauthorized();

  try {
    const { data, error } = await client.rpc('create_share_link', {
      p_target_kind: 'deck',
      p_target_id: deckId,
    });

    if (error || typeof data !== 'string' || data.length < 32) {
      return storeError(error?.message || 'Could not create share link.');
    }

    return { ok: true, token: data, urlPath: `/share/${data}` };
  } catch {
    return storeError('Could not create share link.');
  }
}

export async function revokeSavedShareLink(
  token: string,
  clientOverride?: SupabaseClient | null,
): Promise<DeckStoreResult> {
  const client = resolveClient(clientOverride);
  if (!client) return unauthorized();

  try {
    const { data, error } = await client.rpc('revoke_share_link', { p_token: token });
    if (error) return storeError(error.message || 'Could not revoke share link.');
    if (!data) return storeError('Share link not found.', false);
    return { ok: true };
  } catch {
    return storeError('Could not revoke share link.');
  }
}
