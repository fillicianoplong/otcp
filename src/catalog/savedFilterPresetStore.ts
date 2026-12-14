import { z } from 'zod';

import type { FormatId } from '../format/formatCatalog.ts';
import type { GameId } from '../games/types.ts';
import { getSupabaseClient } from '../shared/supabase/client.ts';
import type { FilterState } from './filterEngine.ts';
import {
  parseFilterPresetFilterState,
  serializeFilterPresetState,
  type SavedFilterPreset,
} from './filterPresetTypes.ts';

const presetSchema = z.object({
  id: z.string(),
  name: z.string(),
  gameId: z.string(),
  formatId: z.string().nullable(),
  filterState: z.unknown(),
  updatedAt: z.string(),
});

const presetsSchema = z.array(presetSchema);

function rowToPreset(row: z.infer<typeof presetSchema>): SavedFilterPreset | null {
  const filterState = parseFilterPresetFilterState(row.filterState);
  if (!filterState) return null;
  return {
    id: row.id,
    name: row.name,
    gameId: row.gameId as GameId,
    formatId: row.formatId as FormatId | null,
    filterState,
    updatedAt: row.updatedAt,
  };
}

export async function listSavedFilterPresets(
  userId: string,
): Promise<SavedFilterPreset[]> {
  const client = getSupabaseClient();
  if (!client) return [];
  const { data, error } = await client
    .from('profiles')
    .select('saved_filter_presets')
    .eq('id', userId)
    .maybeSingle();
  if (error || !data?.saved_filter_presets) return [];
  const parsed = presetsSchema.safeParse(data.saved_filter_presets);
  if (!parsed.success) return [];
  return parsed.data
    .map((row) => rowToPreset(row))
    .filter((preset): preset is SavedFilterPreset => preset !== null);
}

export async function writeSavedFilterPresets(
  userId: string,
  presets: SavedFilterPreset[],
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  const payload = presets.map((preset) => ({
    ...preset,
    filterState: serializeFilterPresetState(preset.filterState),
  }));
  const { error } = await client
    .from('profiles')
    .update({ saved_filter_presets: payload })
    .eq('id', userId);
  return !error;
}

export async function saveSavedFilterPreset(
  userId: string,
  options: {
    name: string;
    gameId: GameId;
    formatId: FormatId | null;
    filterState: FilterState;
  },
): Promise<SavedFilterPreset | null> {
  const existing = await listSavedFilterPresets(userId);
  const created: SavedFilterPreset = {
    id:
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `preset-${Date.now()}`,
    name: options.name.trim(),
    gameId: options.gameId,
    formatId: options.formatId,
    filterState: serializeFilterPresetState(options.filterState),
    updatedAt: new Date().toISOString(),
  };
  const ok = await writeSavedFilterPresets(userId, [...existing, created]);
  return ok ? created : null;
}

export async function deleteSavedFilterPreset(userId: string, id: string): Promise<boolean> {
  const existing = await listSavedFilterPresets(userId);
  const next = existing.filter((preset) => preset.id !== id);
  if (next.length === existing.length) return false;
  return writeSavedFilterPresets(userId, next);
}