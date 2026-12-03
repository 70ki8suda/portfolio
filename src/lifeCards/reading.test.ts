import { describe, expect, it } from 'vitest';
import deck from '../../content/life-cards/deck.json';
import reference from './__fixtures__/compose-reference.json';
// @ts-expect-error plain JS module shared with the static page
import { compose, dayKey, drawThree } from '../../scripts/life-cards/reading.js';

type Card = (typeof deck.cards)[number];
const byId = new Map<string, Card>(deck.cards.map(c => [c.id, c]));

describe('daily three-card reading', () => {
  it('matches the reference composition (build_deck.py compose) for every recorded spread, in both languages', () => {
    expect(reference.length).toBeGreaterThan(400);
    for (const { ids, ja, en } of reference) {
      const trio = ids.map(id => byId.get(id)!);
      expect(compose(deck, trio, 'ja'), ids.join()).toEqual(ja);
      expect(compose(deck, trio, 'en'), ids.join()).toEqual(en);
    }
  });

  it('draws three different cards, the same all day for a device, and another spread on another day', () => {
    const today = drawThree(78, 'device-a', '2026-12-03');
    expect(new Set(today).size).toBe(3);
    expect(today.every((i: number) => i >= 0 && i < 78)).toBe(true);
    expect(drawThree(78, 'device-a', '2026-12-03')).toEqual(today);
    expect(drawThree(78, 'device-a', '2026-12-04')).not.toEqual(today);
    expect(drawThree(78, 'device-b', '2026-12-03')).not.toEqual(today);
  });

  it('reaches every card in every position about equally', () => {
    const seen = [new Array(78).fill(0), new Array(78).fill(0), new Array(78).fill(0)];
    for (let d = 0; d < 78 * 200; d++) drawThree(78, `seed-${d}`, '2026-12-03').forEach((card: number, position: number) => seen[position][card]++);
    for (const counts of seen) { expect(Math.min(...counts)).toBeGreaterThan(130); expect(Math.max(...counts)).toBeLessThan(280); }
  });

  it('uses the local calendar day', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(dayKey(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31');
  });
});
