import {
  writeColumnConfigSetup,
  type ColumnConfigSetup,
} from '../../dataTable/columnConfigStore.ts';
import {
  fetchProfilePreferences,
  PROFILE_PREFERENCE_SYNC_DEBOUNCE_MS,
  updateProfilePreferences,
} from './profileViewPreferences.ts';

let runtimeUserId: string | null = null;
let debounceHandle: ReturnType<typeof setTimeout> | undefined;
const pendingTables = new Map<string, ColumnConfigSetup>();

export function configureTableColumnProfileSync(userId: string | null): void {
  runtimeUserId = userId;
  if (!userId) {
    pendingTables.clear();
    if (debounceHandle !== undefined) {
      clearTimeout(debounceHandle);
      debounceHandle = undefined;
    }
  }
}

export function scheduleProfileTableColumnSync(tableKey: string, setup: ColumnConfigSetup): void {
  if (!runtimeUserId) return;
  pendingTables.set(tableKey, setup);
  if (debounceHandle !== undefined) {
    clearTimeout(debounceHandle);
  }
  debounceHandle = setTimeout(() => {
    debounceHandle = undefined;
    void flushProfileTableColumnSync();
  }, PROFILE_PREFERENCE_SYNC_DEBOUNCE_MS);
}

export async function flushProfileTableColumnSync(): Promise<void> {
  const userId = runtimeUserId;
  if (!userId || pendingTables.size === 0) return;
  const delta = Object.fromEntries(pendingTables.entries());
  pendingTables.clear();

  const existing = await fetchProfilePreferences(userId);
  const priorTables =
    existing.ok && existing.profile?.table_column_prefs?.tables
      ? existing.profile.table_column_prefs.tables
      : {};
  const mergedTables = { ...priorTables, ...delta };
  const priorPrefs = existing.ok ? existing.profile?.table_column_prefs : null;

  await updateProfilePreferences(userId, {
    table_column_prefs: {
      ...(priorPrefs ?? {}),
      tables: mergedTables,
    },
  });
}

export function applyProfileTableColumnSetups(
  tables: Record<string, ColumnConfigSetup> | undefined,
): void {
  if (!tables) return;
  for (const [tableKey, setup] of Object.entries(tables)) {
    writeColumnConfigSetup(tableKey, setup);
  }
}
