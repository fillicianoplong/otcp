import type { DeckExportLists } from './types.ts';
import { decodePasscodeSection, encodePasscodeSection } from './base64.ts';
import { ydkMainIds } from './sectionIds.ts';

const YDKE_PREFIX = 'ydke://';

export function encodeYdke(lists: DeckExportLists): string {
  const main = encodePasscodeSection(ydkMainIds(lists));
  const extra = encodePasscodeSection(lists.extra);
  const side = encodePasscodeSection(lists.side);
  return `${YDKE_PREFIX}${main}!${extra}!${side}!`;
}

export function decodeYdke(
  value: string,
): { ok: true; main: number[]; extra: number[]; side: number[] } | { ok: false } {
  const trimmed = value.trim();
  if (!trimmed.startsWith(YDKE_PREFIX)) return { ok: false };
  const rest = trimmed.slice(YDKE_PREFIX.length);
  const segments = rest.split('!');
  if (segments.length < 4) return { ok: false };
  const [mainSeg, extraSeg, sideSeg] = segments;
  const main = decodePasscodeSection(mainSeg ?? '');
  const extra = decodePasscodeSection(extraSeg ?? '');
  const side = decodePasscodeSection(sideSeg ?? '');
  if (main === null || extra === null || side === null) return { ok: false };
  return { ok: true, main, extra, side };
}

export function listsFromYdkePayload(
  main: number[],
  extra: number[],
  side: number[],
): DeckExportLists {
  return {
    main: [...main],
    extra: [...extra],
    side: [...side],
    skillId: null,
  };
}
