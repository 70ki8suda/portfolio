import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import deck from '../../content/life-cards/deck.json';
import glyphs from '../../content/life-cards/glyphs.json';
import legacyGlyphs from '../../content/life-cards/legacy-glyphs.json';
import legacy from './__fixtures__/legacy-16.json';
import { collectPosts } from '../blog/parsePost';
import { buildPage, PAGES } from '../../scripts/build-life-cards';

const langs = ['ja', 'en'] as const;
const filled = (v: unknown) => typeof v === 'string' && v.trim().length > 0;
const both = (v: { ja?: unknown; en?: unknown } | null | undefined) => !!v && filled(v.ja) && filled(v.en);

describe('life cards deck', () => {
  it('has 22 major and 4 × 14 minor cards with unique ids', () => {
    expect(deck.cards).toHaveLength(78);
    expect(new Set(deck.cards.map(c => c.id)).size).toBe(78);
    expect(deck.cards.filter(c => c.arcana === 'major')).toHaveLength(22);
    for (const s of deck.suits) expect(deck.cards.filter(c => c.suit === s.id), s.id).toHaveLength(14);
  });

  it('gives every card every text the daily reading uses, in both languages', () => {
    for (const c of deck.cards) {
      for (const key of ['name', 'essence', 'question', 'light', 'shadow'] as const) expect(both(c[key]), `${c.id} ${key}`).toBe(true);
      for (const p of deck.positions) { expect(both(c.positions[p.id as 'ground']), `${c.id} position ${p.id}`).toBe(true); expect(both(c.threads[p.id as 'ground']), `${c.id} thread ${p.id}`).toBe(true); }
      expect(c.today.map(a => a.mode).sort(), c.id).toEqual(['solo', 'with']);
      for (const a of c.today) expect(both(a) && a.minutes > 0, c.id).toBe(true);
      expect(c.sources.length, c.id).toBeGreaterThan(0);
      if (c.arcana === 'major') expect(filled(glyphs.major[c.id as keyof typeof glyphs.major]), c.id).toBe(true);
      else if (!c.legacyId && /^\d+$/.test(c.rank!)) expect(filled(glyphs.props[c.id as keyof typeof glyphs.props]), c.id).toBe(true);
    }
    expect(deck.positions.map(p => p.id)).toEqual(['ground', 'blind', 'move']);
    expect(deck.journal).toHaveLength(3);
  });

  it('keeps the 16 original cards word for word, with their own pictures', () => {
    const kept = deck.cards.filter(c => c.legacyId);
    expect(kept.map(c => c.legacyId).sort()).toEqual(Object.keys(legacy.ja).sort());
    for (const c of kept) for (const lang of langs) {
      const old = legacy[lang][c.legacyId as keyof typeof legacy.ja];
      expect({ title: c.name[lang], essence: c.essence[lang], question: c.question[lang], month: c.month?.[lang], year: c.year?.[lang], shadow: c.shadow[lang] }, `${c.id} ${lang}`).toEqual(old);
      expect(filled(legacyGlyphs.glyphs[c.legacyId as keyof typeof legacyGlyphs.glyphs])).toBe(true);
    }
  });

  it('cites only published articles', () => {
    const sources = Object.fromEntries(readdirSync('content/posts').filter(f => f.endsWith('.md')).map(f => [f, readFileSync(`content/posts/${f}`, 'utf8')]));
    const published = new Set(collectPosts(sources, { includeDrafts: false }).map(p => p.slug));
    const english = new Set(readdirSync('content/i18n/en/posts').map(f => f.replace(/\.md$/, '')));
    for (const c of deck.cards) for (const s of c.sources) {
      expect(published.has(s.slug), `${c.id} → ${s.slug}`).toBe(true);
      expect(both(s.learning) && both(s.title), `${c.id} → ${s.slug}`).toBe(true);
    }
    expect(english.size).toBeGreaterThan(0);
  });

  it('never tells the future', () => {
    const ja = /でしょう。|運勢|吉凶|占い師|監修/, en = /\bdestin(?:y|ies|ed)\b|\bfortune|\bfate\b|\bguarantee|\bprophec/i;
    for (const c of deck.cards) {
      const text = JSON.stringify(c);
      expect(text, c.id).not.toMatch(ja);
      expect(text, c.id).not.toMatch(en);
    }
  });

  it('pages in public/ are generated from this deck (npm run life-cards:build)', () => {
    for (const lang of langs) expect(readFileSync(PAGES[lang], 'utf8') === buildPage(lang), PAGES[lang]).toBe(true);
  });
});
