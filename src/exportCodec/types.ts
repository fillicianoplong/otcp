/** Deck lists encoded in YDK / YDKE and editor state. */
export type DeckExportLists = {
  main: number[];
  extra: number[];
  side: number[];
  skillId?: number | null;
};

export type ExportCardMeta = {
  name: string;
  type: string;
};

export type ExportCardLookup = (id: number) => ExportCardMeta | undefined;

export type YdkImportRefusalReason =
  | 'encoding'
  | 'size'
  | 'markers'
  | 'unknown_ids'
  | 'skill_conflict';

export type ImportYdkResult =
  | { ok: true; lists: DeckExportLists }
  | {
      ok: false;
      refused: true;
      reason: YdkImportRefusalReason;
      message: string;
      unknownCount?: number;
    };

export const YDK_MAX_BYTES = 512_000;
export const YDK_MAX_CARD_LINES = 200;