import type { DeckExportLists } from './types.ts';

export type YdkSection = 'main' | 'extra' | 'side';

/** Main deck lines for YDK / YDKE, including an active Speed Duel Skill id at the end. */
export function ydkMainIds(lists: DeckExportLists): number[] {
  const skillId = lists.skillId ?? null;
  if (skillId == null) return [...lists.main];
  return [...lists.main, skillId];
}

export function allDeckIds(lists: DeckExportLists): number[] {
  return [...ydkMainIds(lists), ...lists.extra, ...lists.side];
}
