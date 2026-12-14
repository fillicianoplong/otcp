import { describe, expect, it } from 'vitest';

import { parseUsdInput } from '../../src/prices/parseUsdInput.ts';

describe('parseUsdInput', () => {
  it('parses currency text and blank as null', () => {
    expect(parseUsdInput('')).toBeNull();
    expect(parseUsdInput('$4.50')).toBe(4.5);
    expect(parseUsdInput('12')).toBe(12);
  });
});
