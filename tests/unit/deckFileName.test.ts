import { describe, expect, it } from 'vitest';

import { ydkDownloadFilename } from '../../src/exportCodec/deckFileName.ts';

describe('ydkDownloadFilename', () => {
  it('uses the deck name and appends .ydk', () => {
    expect(ydkDownloadFilename('Weekend locals')).toBe('Weekend locals.ydk');
  });

  it('strips invalid path characters', () => {
    expect(ydkDownloadFilename('My:Deck?')).toBe('MyDeck.ydk');
  });

  it('falls back when the name is empty', () => {
    expect(ydkDownloadFilename('   ')).toBe('Untitled deck.ydk');
  });

  it('does not double the extension', () => {
    expect(ydkDownloadFilename('list.ydk')).toBe('list.ydk');
  });
});
