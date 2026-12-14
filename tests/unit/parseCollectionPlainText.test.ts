import { describe, expect, it } from 'vitest';

import { parseCollectionPlainText } from '../../src/exportCodec/parseCollectionPlainText.ts';

describe('parseCollectionPlainText', () => {
  it('parses qty and name lines', () => {
    const byName = new Map([['dark magician', 46986420]]);
    const result = parseCollectionPlainText('2x Dark Magician', byName);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.lines).toEqual([{ cardId: 46986420, quantity: 2 }]);
    }
  });

  it('refuses unknown names', () => {
    const result = parseCollectionPlainText('1 Unknown Card', new Map());
    expect(result.ok).toBe(false);
  });
});
