/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it } from 'vitest';

import {
  COLUMN_CONFIG_STORAGE_VERSION,
  readColumnConfigSetup,
  writeColumnConfigSetup,
} from '../../src/dataTable/columnConfigStore.ts';
import type { TableColumn } from '../../src/ui/tableColumns.ts';

const COLUMNS: readonly TableColumn[] = [
  { id: 'name', label: 'Name', locked: true },
  { id: 'qty', label: 'Qty' },
  { id: 'set', label: 'Set' },
];

const TABLE_KEY = 'unit-test-table';

afterEach(() => {
  localStorage.clear();
});

describe('columnConfigStore', () => {
  it('returns defaults when nothing is saved', () => {
    const setup = readColumnConfigSetup(TABLE_KEY, COLUMNS);
    expect(setup.order).toEqual(['name', 'qty', 'set']);
    expect(setup.visibility.qty).toBe(true);
  });

  it('persists visibility and order', () => {
    writeColumnConfigSetup(TABLE_KEY, {
      visibility: { qty: false, set: true },
      order: ['set', 'qty'],
    });
    const raw = localStorage.getItem(`otcp:column-config:v1:${TABLE_KEY}`);
    expect(raw).toBeTruthy();
    const setup = readColumnConfigSetup(TABLE_KEY, COLUMNS);
    expect(setup.visibility.qty).toBe(false);
    expect(setup.order.indexOf('set')).toBeLessThan(setup.order.indexOf('qty'));
    const parsed = JSON.parse(raw!);
    expect(parsed.version).toBe(COLUMN_CONFIG_STORAGE_VERSION);
  });
});
