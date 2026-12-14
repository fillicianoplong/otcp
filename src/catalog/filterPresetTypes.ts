import { z } from 'zod';

import type { FormatId } from '../format/formatCatalog.ts';
import type { GameId } from '../games/types.ts';
import {
  FILTER_STATE_VERSION,
  parseFilterState,
  serializeFilterState,
  type FilterState,
} from './filterEngine.ts';

const filterStateSchema = z.object({
  version: z.literal(FILTER_STATE_VERSION),
  facets: z.record(z.string(), z.unknown()),
});

export type SavedFilterPreset = {
  id: string;
  name: string;
  gameId: GameId;
  formatId: FormatId | null;
  filterState: FilterState;
  updatedAt: string;
};

export function parseFilterPresetFilterState(raw: unknown): FilterState | null {
  if (typeof raw === 'string') {
    try {
      return parseFilterState(raw);
    } catch {
      return null;
    }
  }
  const parsed = filterStateSchema.safeParse(raw);
  if (!parsed.success) return null;
  try {
    return parseFilterState(serializeFilterState(parsed.data as FilterState));
  } catch {
    return null;
  }
}

export function serializeFilterPresetState(state: FilterState): FilterState {
  return parseFilterState(serializeFilterState(state));
}
