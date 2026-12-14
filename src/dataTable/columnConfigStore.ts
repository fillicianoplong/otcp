import { readLocalStorageString, writeLocalStorageString } from '../shared/safeLocalStorage.ts';
import {
  defaultTableColumnVisibility,
  normalizeTableColumnOrder,
  tableColumnVisibilityFromRecord,
  type TableColumn,
  type TableColumnVisibility,
} from '../ui/tableColumns.ts';

export const COLUMN_CONFIG_STORAGE_VERSION = 1;
const STORAGE_PREFIX = 'otcp:column-config:v1:';

export type ColumnConfigSetup = {
  visibility: TableColumnVisibility;
  order: string[];
};

const listeners = new Map<string, Set<() => void>>();

function storageKey(tableKey: string): string {
  return `${STORAGE_PREFIX}${tableKey}`;
}

function fallbackSetup(columns: readonly TableColumn[]): ColumnConfigSetup {
  return {
    visibility: defaultTableColumnVisibility(columns),
    order: normalizeTableColumnOrder(columns, null),
  };
}

function notify(tableKey: string): void {
  const set = listeners.get(tableKey);
  if (!set) return;
  for (const listener of set) {
    listener();
  }
}

export function subscribeColumnConfig(tableKey: string, onChange: () => void): () => void {
  let set = listeners.get(tableKey);
  if (!set) {
    set = new Set();
    listeners.set(tableKey, set);
  }
  set.add(onChange);
  return () => {
    set?.delete(onChange);
    if (set?.size === 0) {
      listeners.delete(tableKey);
    }
  };
}

/** Read saved column visibility and order for a table key (guest localStorage). */
export function readColumnConfigSetup(
  tableKey: string,
  columns: readonly TableColumn[],
): ColumnConfigSetup {
  const raw = readLocalStorageString(storageKey(tableKey));
  if (raw === null) return fallbackSetup(columns);
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return fallbackSetup(columns);
    }
    const record = parsed as Record<string, unknown>;
    if (record.version !== COLUMN_CONFIG_STORAGE_VERSION) {
      return fallbackSetup(columns);
    }
    const visibilityRecord =
      record.visibility &&
      typeof record.visibility === 'object' &&
      !Array.isArray(record.visibility)
        ? (record.visibility as Record<string, unknown>)
        : null;
    const order = Array.isArray(record.order)
      ? record.order.filter((id): id is string => typeof id === 'string')
      : null;
    return {
      visibility: tableColumnVisibilityFromRecord(columns, visibilityRecord),
      order: normalizeTableColumnOrder(columns, order),
    };
  } catch {
    return fallbackSetup(columns);
  }
}

export function writeColumnConfigSetup(tableKey: string, setup: ColumnConfigSetup): void {
  writeLocalStorageString(
    storageKey(tableKey),
    JSON.stringify({
      version: COLUMN_CONFIG_STORAGE_VERSION,
      visibility: setup.visibility,
      order: setup.order,
    }),
  );
  notify(tableKey);
}

export function parseColumnConfigSetupLoose(raw: unknown): ColumnConfigSetup | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  if (
    !record.visibility ||
    typeof record.visibility !== 'object' ||
    Array.isArray(record.visibility)
  ) {
    return null;
  }
  const visibility: TableColumnVisibility = {};
  for (const [key, value] of Object.entries(record.visibility as Record<string, unknown>)) {
    if (typeof value === 'boolean') visibility[key] = value;
  }
  const order = Array.isArray(record.order)
    ? record.order.filter((id): id is string => typeof id === 'string')
    : [];
  return { visibility, order };
}

export function parseColumnConfigSetup(
  columns: readonly TableColumn[],
  raw: unknown,
): ColumnConfigSetup | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  const visibility =
    record.visibility && typeof record.visibility === 'object' && !Array.isArray(record.visibility)
      ? tableColumnVisibilityFromRecord(columns, record.visibility as Record<string, unknown>)
      : null;
  const order = Array.isArray(record.order)
    ? record.order.filter((id): id is string => typeof id === 'string')
    : null;
  if (!visibility) return null;
  return {
    visibility,
    order: normalizeTableColumnOrder(columns, order),
  };
}
