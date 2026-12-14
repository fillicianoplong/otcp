import type { ExportCardLookup } from './types.ts';
import {
  YDK_MAX_BYTES,
  YDK_MAX_CARD_LINES,
  type DeckExportLists,
  type ImportYdkResult,
} from './types.ts';
import { ydkMainIds } from './sectionIds.ts';
import type { YdkSection } from './sectionIds.ts';

const MARKER_MAIN = '#main';
const MARKER_EXTRA = '#extra';
const MARKER_SIDE = '!side';

export function normalizeYdkMarker(line: string): YdkSection | 'skip' | 'invalid' {
  const trimmed = line.trim();
  if (trimmed === '' || trimmed.startsWith('#')) {
    if (trimmed === MARKER_MAIN || trimmed.startsWith(`${MARKER_MAIN} `)) return 'main';
    if (trimmed === MARKER_EXTRA || trimmed.startsWith(`${MARKER_EXTRA} `)) return 'extra';
    return trimmed === '' ? 'skip' : 'invalid';
  }
  if (trimmed === MARKER_SIDE || trimmed.startsWith(`${MARKER_SIDE} `)) return 'side';
  return 'invalid';
}

export function encodeYdk(lists: DeckExportLists): string {
  const sections: string[] = [
    MARKER_MAIN,
    ...ydkMainIds(lists).map(String),
    MARKER_EXTRA,
    ...lists.extra.map(String),
    MARKER_SIDE,
    ...lists.side.map(String),
  ];
  return `${sections.join('\n')}\n`;
}

type ParsedYdkSections = {
  main: number[];
  extra: number[];
  side: number[];
};

function parseYdkSections(text: string): ParsedYdkSections | { invalid: true } {
  let section: YdkSection = 'main';
  const parsed: ParsedYdkSections = { main: [], extra: [], side: [] };

  for (const rawLine of text.split(/\r?\n/)) {
    const marker = normalizeYdkMarker(rawLine);
    if (marker === 'skip') continue;
    if (marker === 'invalid') {
      const trimmed = rawLine.trim();
      if (trimmed.startsWith('!') || trimmed.startsWith('#')) {
        return { invalid: true };
      }
    }
    if (marker === 'main' || marker === 'extra' || marker === 'side') {
      section = marker;
      continue;
    }
    const idText = rawLine.trim();
    if (!/^\d+$/.test(idText)) {
      if (idText.length > 0) return { invalid: true };
      continue;
    }
    const id = Number(idText);
    if (!Number.isSafeInteger(id)) return { invalid: true };
    parsed[section].push(id);
  }

  return parsed;
}

function applySkillImportRules(
  parsed: ParsedYdkSections,
  lookup: ExportCardLookup,
): ImportYdkResult {
  const isSkillId = (id: number) => lookup(id)?.type === 'Skill Card';

  const mainSkills = parsed.main.filter(isSkillId);
  const sideSkills = parsed.side.filter(isSkillId);

  if (mainSkills.length > 1) {
    return {
      ok: false,
      refused: true,
      reason: 'skill_conflict',
      message: 'Only one Speed Duel Skill card is allowed.',
    };
  }

  let skillId: number | null = null;
  let main = [...parsed.main];
  let side = [...parsed.side];

  if (mainSkills.length === 1) {
    skillId = mainSkills[0]!;
    main = main.filter((id) => id !== skillId);
  } else if (sideSkills.length === 1 && sideSkills.length === side.filter(isSkillId).length) {
    skillId = sideSkills[0]!;
    side = side.filter((id) => id !== skillId);
  } else if (sideSkills.length > 1 && mainSkills.length === 0) {
    return {
      ok: false,
      refused: true,
      reason: 'skill_conflict',
      message: 'Only one Speed Duel Skill card is allowed.',
    };
  }

  const unknown: number[] = [];
  for (const id of [...main, ...parsed.extra, ...side, ...(skillId != null ? [skillId] : [])]) {
    if (!lookup(id)) unknown.push(id);
  }

  if (unknown.length > 0) {
    return {
      ok: false,
      refused: true,
      reason: 'unknown_ids',
      message: `Unknown card id${unknown.length === 1 ? '' : 's'} in the file.`,
      unknownCount: unknown.length,
    };
  }

  return {
    ok: true,
    lists: {
      main,
      extra: [...parsed.extra],
      side,
      skillId,
    },
  };
}

export function importYdk(text: string, lookup: ExportCardLookup): ImportYdkResult {
  if (text.includes('\uFFFD')) {
    return {
      ok: false,
      refused: true,
      reason: 'encoding',
      message: 'The file must be UTF-8 text.',
    };
  }

  const byteLength = new TextEncoder().encode(text).length;
  if (byteLength > YDK_MAX_BYTES) {
    return {
      ok: false,
      refused: true,
      reason: 'size',
      message: 'The YDK file is too large.',
    };
  }

  const sections = parseYdkSections(text);
  if ('invalid' in sections) {
    return {
      ok: false,
      refused: true,
      reason: 'markers',
      message: 'The file does not use valid #main, #extra, and !side markers.',
    };
  }

  const cardLineCount = sections.main.length + sections.extra.length + sections.side.length;
  if (cardLineCount > YDK_MAX_CARD_LINES) {
    return {
      ok: false,
      refused: true,
      reason: 'size',
      message: 'The YDK file lists too many cards.',
    };
  }

  return applySkillImportRules(sections, lookup);
}
