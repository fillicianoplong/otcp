import type { ExportCardLookup } from './types.ts';

export type ParsedCollectionLine = {
  cardId: number;
  quantity: number;
  setCode?: string;
};

export type ParseCollectionPlainTextResult =
  { ok: true; lines: ParsedCollectionLine[] } | { ok: false; errors: string[] };

const LINE_RE = /^\s*(\d+)\s*[xX]?\s+(.+?)\s*$/;

function normalizeName(name: string): string {
  return name.trim().toLowerCase();
}

export function buildNameLookupFromExportLookup(
  lookup: ExportCardLookup,
  ids: readonly number[],
): Map<string, number> {
  const byName = new Map<string, number>();
  for (const id of ids) {
    const meta = lookup(id);
    if (!meta) continue;
    const key = normalizeName(meta.name);
    if (!byName.has(key)) {
      byName.set(key, id);
    }
  }
  return byName;
}

export function parseCollectionPlainText(
  text: string,
  nameToId: ReadonlyMap<string, number>,
): ParseCollectionPlainTextResult {
  const errors: string[] = [];
  const lines: ParsedCollectionLine[] = [];
  const rawLines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const [index, line] of rawLines.entries()) {
    const match = LINE_RE.exec(line);
    if (!match) {
      errors.push(`Line ${index + 1}: could not parse quantity and name.`);
      continue;
    }
    const quantity = Number.parseInt(match[1]!, 10);
    let namePart = match[2]!.trim();
    let setCode: string | undefined;
    const bracket = /\[([^\]]+)\]\s*$/.exec(namePart);
    if (bracket) {
      setCode = bracket[1]!.trim();
      namePart = namePart.slice(0, bracket.index).trim();
    }
    const cardId = nameToId.get(normalizeName(namePart));
    if (!cardId) {
      errors.push(`Line ${index + 1}: unknown card “${namePart}”.`);
      continue;
    }
    lines.push({ cardId, quantity, ...(setCode ? { setCode } : {}) });
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, lines };
}
