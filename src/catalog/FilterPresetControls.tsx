import { useCallback, useEffect, useState } from 'react';

import type { FormatId } from '../format/formatCatalog.ts';
import type { GameId } from '../games/types.ts';
import { useAuth } from '../shared/auth';
import { Button } from '../ui/Button.tsx';
import { Input } from '../ui/Input.tsx';
import type { FilterState } from './filterEngine.ts';
import {
  deleteGuestFilterPreset,
  listGuestFilterPresets,
  saveGuestFilterPreset,
} from './guestFilterPresetStore.ts';
import type { SavedFilterPreset } from './filterPresetTypes.ts';
import {
  deleteSavedFilterPreset,
  listSavedFilterPresets,
  saveSavedFilterPreset,
} from './savedFilterPresetStore.ts';

type FilterPresetControlsProps = {
  gameId: GameId;
  formatId: FormatId | null;
  filterState: FilterState;
  onApplyPreset: (preset: SavedFilterPreset) => void;
};

export function FilterPresetControls({
  gameId,
  formatId,
  filterState,
  onApplyPreset,
}: FilterPresetControlsProps) {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const [presets, setPresets] = useState<SavedFilterPreset[]>([]);
  const [nameDraft, setNameDraft] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (userId) {
      setPresets(await listSavedFilterPresets(userId));
      return;
    }
    setPresets(listGuestFilterPresets());
  }, [userId]);

  useEffect(() => {
    queueMicrotask(() => {
      void reload();
    });
  }, [reload]);

  if (!userId) {
    return (
      <p className="text-xs text-text-2">Sign in to save filter presets for this game.</p>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-md border border-border bg-surface p-3">
      <p className="text-sm font-medium text-heading">Saved filter presets</p>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const trimmed = nameDraft.trim();
          if (!trimmed) return;
          void (async () => {
            const created = userId
              ? await saveSavedFilterPreset(userId, {
                  name: trimmed,
                  gameId,
                  formatId,
                  filterState,
                })
              : saveGuestFilterPreset({ name: trimmed, gameId, formatId, filterState });
            if (!created) {
              setMessage('Could not save preset.');
              return;
            }
            setNameDraft('');
            setMessage(`Saved “${created.name}”.`);
            await reload();
          })();
        }}
      >
        <label className="flex min-w-[10rem] flex-1 flex-col gap-1 text-xs text-text">
          Preset name
          <Input
            field="compact"
            value={nameDraft}
            onChange={(event) => setNameDraft(event.target.value)}
            placeholder="My filters"
          />
        </label>
        <Button type="submit" variant="secondary">
          Save current filters
        </Button>
      </form>
      {presets.length > 0 ? (
        <ul className="divide-y divide-edge rounded-md border border-border">
          {presets.map((preset) => (
            <li key={preset.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
              <span className="text-sm text-heading">{preset.name}</span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => onApplyPreset(preset)}
                >
                  Apply
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    void (async () => {
                      const removed = userId
                        ? await deleteSavedFilterPreset(userId, preset.id)
                        : deleteGuestFilterPreset(preset.id);
                      if (removed) {
                        setMessage('Preset deleted.');
                        await reload();
                      }
                    })();
                  }}
                >
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-text-2">No presets saved yet.</p>
      )}
      {message ? (
        <p className="text-xs text-heading" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}