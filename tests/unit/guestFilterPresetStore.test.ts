/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it } from 'vitest';

import { emptyFilterState } from '../../src/catalog/filterEngine.ts';
import {
  deleteGuestFilterPreset,
  listGuestFilterPresets,
  saveGuestFilterPreset,
} from '../../src/catalog/guestFilterPresetStore.ts';

afterEach(() => {
  localStorage.clear();
});

describe('guestFilterPresetStore', () => {
  it('saves and deletes presets locally', () => {
    const saved = saveGuestFilterPreset({
      name: 'Spell focused',
      gameId: 'yugioh',
      formatId: 'advanced',
      filterState: emptyFilterState(),
    });
    expect(listGuestFilterPresets()).toHaveLength(1);
    expect(deleteGuestFilterPreset(saved.id)).toBe(true);
    expect(listGuestFilterPresets()).toHaveLength(0);
  });
});
