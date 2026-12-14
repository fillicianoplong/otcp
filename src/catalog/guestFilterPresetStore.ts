import { z } from 'zod';

import { readLocalStorageString, writeLocalStorageString } from '../shared/safeLocalStorage.ts';
import type { SavedFilterPreset } from './filterPresetTypes.ts';
import { parseFilterPresetFilterState, serializeFilterPresetState } from './filterPresetTypes.ts';
import type { FilterState } from './filterEngine.ts';
import type { FormatId } from '../format/formatCatalog.ts';
import type { GameId } from '../games/types.ts';

export const GUEST_FILTER_PRESETS_STORAGE_KEY = 'otcp:guest-filter-presets:v1';
export const GUEST_FILTER_PRESETS_STORAGE_VERSION = 1;

const presetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  gameId: z.string(),
  formatId: z.string().nullable(),
  filterState: z.unknown(),
  updatedAt: z.string(),
});

const envelopeSchema = z.object({
  version: z.literal(GUEST_FILTER_PRESETS_STORAGE_VERSION),
  presets: z.array(presetSchema),
});

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `preset-${Date.now()}`;
}

function readPresets(): SavedFilterPreset[] {
  const raw = readLocalStorageString(GUEST_FILTER_PRESETS_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = envelopeSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return [];
    const presets: SavedFilterPreset[] = [];
    for (const row of parsed.data.presets) {
      const filterState = parseFilterPresetFilterState(row.filterState);
      if (!filterState) continue;
      presets.push({
        id: row.id,
        name: row.name,
        gameId: row.gameId as GameId,
        formatId: row.formatId as FormatId | null,
        filterState,
        updatedAt: row.updatedAt,
      });
    }
    return presets;
  } catch {
    return [];
  }
}

function writePresets(presets: SavedFilterPreset[]): void {
  writeLocalStorageString(
    GUEST_FILTER_PRESETS_STORAGE_KEY,
    JSON.stringify({
      version: GUEST_FILTER_PRESETS_STORAGE_VERSION,
      presets: presets.map((preset) => ({
        ...preset,
        filterState: serializeFilterPresetState(preset.filterState),
      })),
    }),
  );
}

export function listGuestFilterPresets(): SavedFilterPreset[] {
  return readPresets();
}

export function saveGuestFilterPreset(options: {
  name: string;
  gameId: GameId;
  formatId: FormatId | null;
  filterState: FilterState;
}): SavedFilterPreset {
  const presets = readPresets();
  const created: SavedFilterPreset = {
    id: newId(),
    name: options.name.trim(),
    gameId: options.gameId,
    formatId: options.formatId,
    filterState: serializeFilterPresetState(options.filterState),
    updatedAt: new Date().toISOString(),
  };
  presets.push(created);
  writePresets(presets);
  return created;
}

export function deleteGuestFilterPreset(id: string): boolean {
  const presets = readPresets();
  const next = presets.filter((preset) => preset.id !== id);
  if (next.length === presets.length) return false;
  writePresets(next);
  return true;
}