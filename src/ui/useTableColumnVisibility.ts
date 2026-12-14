import { useCallback, useState } from 'react';

import {
  readColumnConfigSetup,
  writeColumnConfigSetup,
  type ColumnConfigSetup,
} from '../dataTable/columnConfigStore.ts';
import { scheduleProfileTableColumnSync } from '../shared/profile/tableColumnProfileSync.ts';
import {
  normalizeTableColumnOrder,
  tableColumnVisibilityFromRecord,
  TABLE_COLUMN_STORAGE_PREFIX,
  type TableColumn,
  type TableColumnVisibility,
} from './tableColumns.ts';
import { readLocalStorageString } from '../shared/safeLocalStorage.ts';

/** @deprecated Legacy key prefix; reads migrate on first write. */
function legacyStorageKeyFor(tableId: string): string {
  return `${TABLE_COLUMN_STORAGE_PREFIX}${tableId}`;
}

export type TableColumnSetup = ColumnConfigSetup;

function readLegacySetup(
  tableId: string,
  columns: readonly TableColumn[],
): TableColumnSetup | null {
  const raw = readLocalStorageString(legacyStorageKeyFor(tableId));
  if (raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const record = parsed as Record<string, unknown>;
    const visibilityRecord =
      record.visibility &&
      typeof record.visibility === 'object' &&
      !Array.isArray(record.visibility)
        ? (record.visibility as Record<string, unknown>)
        : record;
    const order = Array.isArray(record.order)
      ? record.order.filter((id) => typeof id === 'string')
      : null;
    return {
      visibility: tableColumnVisibilityFromRecord(columns, visibilityRecord),
      order: normalizeTableColumnOrder(columns, order),
    };
  } catch {
    return null;
  }
}

export function readStoredTableColumnSetup(
  tableId: string,
  columns: readonly TableColumn[],
): TableColumnSetup {
  const current = readColumnConfigSetup(tableId, columns);
  const legacy = readLegacySetup(tableId, columns);
  if (!legacy) return current;
  writeColumnConfigSetup(tableId, legacy);
  return legacy;
}

export function readStoredTableColumnVisibility(
  tableId: string,
  columns: readonly TableColumn[],
): TableColumnVisibility {
  return readStoredTableColumnSetup(tableId, columns).visibility;
}

/** Per-table column visibility and order, remembered in the same localStorage key. */
export function useTableColumnSetup(
  tableId: string,
  columns: readonly TableColumn[],
): {
  visibility: TableColumnVisibility;
  order: readonly string[];
  setVisibility: (next: TableColumnVisibility) => void;
  setOrder: (next: readonly string[]) => void;
} {
  const [setup, setSetup] = useState(() => readStoredTableColumnSetup(tableId, columns));

  const persist = useCallback(
    (stored: TableColumnSetup) => {
      writeColumnConfigSetup(tableId, stored);
      scheduleProfileTableColumnSync(tableId, stored);
    },
    [tableId],
  );

  const setVisibility = useCallback(
    (next: TableColumnVisibility) => {
      setSetup((current) => {
        const stored: TableColumnSetup = {
          visibility: tableColumnVisibilityFromRecord(columns, next),
          order: normalizeTableColumnOrder(columns, current.order),
        };
        persist(stored);
        return stored;
      });
    },
    [columns, persist],
  );

  const setOrder = useCallback(
    (next: readonly string[]) => {
      setSetup((current) => {
        const stored: TableColumnSetup = {
          visibility: current.visibility,
          order: normalizeTableColumnOrder(columns, next),
        };
        persist(stored);
        return stored;
      });
    },
    [columns, persist],
  );

  return {
    visibility: setup.visibility,
    order: setup.order,
    setVisibility,
    setOrder,
  };
}

/** Per-table column visibility, remembered in localStorage the same way Search remembers a setup. */
export function useTableColumnVisibility(
  tableId: string,
  columns: readonly TableColumn[],
): readonly [TableColumnVisibility, (next: TableColumnVisibility) => void] {
  const { visibility, setVisibility } = useTableColumnSetup(tableId, columns);
  return [visibility, setVisibility] as const;
}
