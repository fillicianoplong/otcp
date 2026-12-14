import { buildAccountPathWithReturn } from '../shared/auth/accountUrl.ts';

export function listShareRequiresAccountPath(isSignedIn: boolean, listId: string): string | null {
  if (isSignedIn) return null;
  return buildAccountPathWithReturn(`/lists/edit/${listId}`);
}
