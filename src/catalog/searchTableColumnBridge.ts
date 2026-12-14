import {
  readColumnConfigSetup,
  writeColumnConfigSetup,
  type ColumnConfigSetup,
} from '../dataTable/columnConfigStore.ts';
import {
  CATALOG_TABLE_OPTIONAL_COLUMN_DEFS,
  catalogTableVisibilityFromRecord,
  normalizeCatalogTableColumnOrder,
  type CatalogTableColumnVisibility,
  type CatalogTableOptionalColumnId,
} from './catalogTableColumns.ts';
import {
  normalizeTableColumnOrder,
  type TableColumn,
  type TableColumnVisibility,
} from '../ui/tableColumns.ts';

export const SEARCH_TABLE_COLUMN_KEY = 'search';

export const SEARCH_DATA_TABLE_COLUMNS: readonly TableColumn[] = [
  { id: 'name', label: 'Name', locked: true },
  ...CATALOG_TABLE_OPTIONAL_COLUMN_DEFS.map((column) => ({
    id: column.id,
    label: column.label,
    defaultVisible: column.defaultVisible,
  })),
];

export function catalogVisibilityFromColumnSetup(setup: ColumnConfigSetup): CatalogTableColumnVisibility {
  return catalogTableVisibilityFromRecord(setup.visibility);
}

export function columnSetupFromCatalogVisibility(
  visibility: CatalogTableColumnVisibility,
  order: readonly CatalogTableOptionalColumnId[],
): ColumnConfigSetup {
  const tableVisibility: TableColumnVisibility = {};
  for (const column of CATALOG_TABLE_OPTIONAL_COLUMN_DEFS) {
    const value = visibility[column.id];
    if (typeof value === 'boolean') tableVisibility[column.id] = value;
  }
  return {
    visibility: tableVisibility,
    order: normalizeTableColumnOrder(SEARCH_DATA_TABLE_COLUMNS, order),
  };
}

export function readSearchColumnConfigSetup(): ColumnConfigSetup {
  return readColumnConfigSetup(SEARCH_TABLE_COLUMN_KEY, SEARCH_DATA_TABLE_COLUMNS);
}

export function writeSearchColumnConfigSetup(setup: ColumnConfigSetup): void {
  writeColumnConfigSetup(SEARCH_TABLE_COLUMN_KEY, setup);
}