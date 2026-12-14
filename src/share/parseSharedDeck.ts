import { isKnownFormatId, type FormatId } from '../format/formatCatalog.ts';
import type { GuestDeckDraft } from '../deckStore/types.ts';

function parseCardIds(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => Number(entry))
    .filter((id) => Number.isFinite(id) && id > 0);
}

export function sharedDeckFromOpenPayload(payload: Record<string, unknown>): GuestDeckDraft | null {
  const id = typeof payload.id === 'string' ? payload.id : null;
  const name = typeof payload.name === 'string' ? payload.name : null;
  const formatRaw = typeof payload.format_id === 'string' ? payload.format_id : null;
  const updatedAt =
    typeof payload.updated_at === 'string' ? payload.updated_at : new Date().toISOString();
  if (!id || !name || !formatRaw || !isKnownFormatId(formatRaw)) {
    return null;
  }
  const genesysCap =
    payload.genesys_cap != null ? Number(payload.genesys_cap) : undefined;
  return {
    id,
    name,
    formatId: formatRaw as FormatId,
    main: parseCardIds(payload.main),
    extra: parseCardIds(payload.extra),
    side: parseCardIds(payload.side),
    ...(genesysCap != null && Number.isFinite(genesysCap) ? { genesysCap } : {}),
    skillId:
      payload.skill_id != null && Number.isFinite(Number(payload.skill_id))
        ? Number(payload.skill_id)
        : null,
    updatedAt,
  };
}