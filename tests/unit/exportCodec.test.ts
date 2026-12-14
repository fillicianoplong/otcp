import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import sampleDevDataset from '../../public/data/datasets/sample-dev.json';
import type { YugiohCard } from '../../src/shared/schema/card.ts';
import {
  encodeMassEntry,
  encodePlainTextDeck,
  encodeYdk,
  encodeYdke,
  decodeYdke,
  importYdk,
  type DeckExportLists,
  type ExportCardLookup,
} from '../../src/exportCodec/index.ts';

const cards = sampleDevDataset.cards as YugiohCard[];

function lookupFromSample(): ExportCardLookup {
  const byId = new Map(cards.map((card) => [card.id, card]));
  return (id) => {
    const card = byId.get(id);
    if (!card) return undefined;
    return { name: card.name, type: card.type };
  };
}

function cardId(name: string): number {
  const card = cards.find((entry) => entry.name === name);
  if (!card) throw new Error(`missing ${name}`);
  return card.id;
}

const SAMPLE_LISTS: DeckExportLists = {
  main: [cardId('Dark Magician'), cardId('Dark Magician'), cardId('Monster Reborn')],
  extra: [cardId('Stardust Dragon')],
  side: [cardId('Mirror Force')],
  skillId: null,
};

describe('export codec', () => {
  const lookup = lookupFromSample();

  it('round-trips YDK for an Advanced deck', () => {
    const encoded = encodeYdk(SAMPLE_LISTS);
    expect(encoded).toContain('#main\n');
    expect(encoded).toContain('#extra\n');
    expect(encoded).toContain('!side\n');
    const imported = importYdk(encoded, lookup);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;
    expect(imported.lists).toEqual(SAMPLE_LISTS);
  });

  it('places a Speed Duel Skill under #main on export and import', () => {
    const skillId = 300302050;
    const lists: DeckExportLists = {
      main: [cardId('Dark Magician')],
      extra: [],
      side: [],
      skillId,
    };
    const encoded = encodeYdk(lists);
    expect(encoded).toMatch(/#main\n[\s\S]*\n300302050\n/);
    const imported = importYdk(encoded, (id) => {
      if (id === skillId) return { name: 'HEROES UNITE - FUSION!!', type: 'Skill Card' };
      return lookup(id);
    });
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;
    expect(imported.lists.skillId).toBe(skillId);
    expect(imported.lists.main).toEqual(lists.main);
  });

  it('imports a Skill id only in !side when it is the sole Skill', () => {
    const skillId = 300201002;
    const ydk = ['#main', '46986420', '#extra', '!side', String(skillId)].join('\n');
    const imported = importYdk(ydk, (id) => {
      if (id === skillId) return { name: 'Kintama Skill', type: 'Skill Card' };
      return lookup(id);
    });
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;
    expect(imported.lists.skillId).toBe(skillId);
    expect(imported.lists.side).toEqual([]);
  });

  it('round-trips YDKE passcode segments', () => {
    const url = encodeYdke(SAMPLE_LISTS);
    expect(url.startsWith('ydke://')).toBe(true);
    const decoded = decodeYdke(url);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    const roundTrip = importYdk(
      encodeYdk({ ...SAMPLE_LISTS, main: decoded.main, extra: decoded.extra, side: decoded.side }),
      lookup,
    );
    expect(roundTrip.ok).toBe(true);
    if (!roundTrip.ok) return;
    expect(roundTrip.lists.main).toEqual(SAMPLE_LISTS.main);
    expect(roundTrip.lists.extra).toEqual(SAMPLE_LISTS.extra);
    expect(roundTrip.lists.side).toEqual(SAMPLE_LISTS.side);
  });

  it('encodes Mass Entry and plain text lines', () => {
    const mass = encodeMassEntry(SAMPLE_LISTS, lookup);
    expect(mass).toContain('2 Dark Magician');
    expect(mass).toContain('1 Monster Reborn');
    expect(mass).toContain('1 Stardust Dragon');
    expect(mass).toContain('1 Mirror Force');

    const plain = encodePlainTextDeck(SAMPLE_LISTS, lookup);
    expect(plain).toContain('Main');
    expect(plain).toContain('2x Dark Magician');
    expect(plain).toContain('Extra');
    expect(plain).toContain('1x Stardust Dragon');
    expect(plain).toContain('Side');
  });

  it('accepts YGOPRODeck marker trailing spaces from spike samples', () => {
    const samplePath = join(process.cwd(), 'spikes/s05/samples/yami-bakura-738649.ydk');
    const raw = readFileSync(samplePath, 'utf8');
    const spikeLookup: ExportCardLookup = (id) => {
      const card = cards.find((entry) => entry.id === id);
      if (card) return { name: card.name, type: card.type };
      if (id === 300205001) return { name: 'Inner Conflict', type: 'Skill Card' };
      return { name: `Card ${id}`, type: 'Normal Monster' };
    };
    const result = importYdk(raw, spikeLookup);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lists.skillId).toBe(300205001);
  });

  it('refuses unknown ids', () => {
    const ydk = encodeYdk(SAMPLE_LISTS) + '99999999\n';
    const result = importYdk(ydk, lookup);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe('unknown_ids');
  });
});
