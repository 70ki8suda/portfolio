import { describe, expect, it } from 'vitest';
import sections from './content.json';
import { folios, links, senseRows, sources } from './model';

describe('Heart Sutra editorial integrity', () => {
  it('includes every section exactly once in the ten folios', () => {
    expect(folios.flatMap(f => [...f.sections])).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
    expect(sections.map(s => s.id)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
    const text = sections.map(s => s.original.replaceAll(' ', '')).join('');
    expect(text).toHaveLength(262);
    expect(text.startsWith('観自在菩薩行深般若波羅蜜多時')).toBe(true);
    expect(text.endsWith('羯諦羯諦波羅羯諦波羅僧羯諦菩提薩婆訶')).toBe(true);
    expect(text).toContain('無智亦無得以無所得故菩提薩埵');
    expect(text).toContain('遠離一切顛倒夢想');
  });

  it('has aligned Japanese readings, both explanations, and resolvable sources for all sections', () => {
    for (const section of sections) {
      expect(section.original.split(' ')).toHaveLength(section.reading.split(' ').length);
      for (const locale of ['ja', 'en'] as const) {
        expect(section.title[locale].length).toBeGreaterThan(0);
        expect(section.explanation[locale].length).toBeGreaterThan(20);
        for (const term of section.terms) expect(term.meaning[locale].length).toBeGreaterThan(0);
      }
      expect(section.sourceIds).toContain('text');
      for (const id of section.sourceIds) expect(sources.some(source => source.id === id)).toBe(true);
    }
  });

  it('expands both abbreviations without losing their endpoints', () => {
    expect(senseRows).toHaveLength(6);
    expect(senseRows.flatMap(row => row.slice(0, 3))).toHaveLength(18);
    expect(senseRows[0][0]).toBe('眼');
    expect(senseRows[5][2]).toBe('意識');
    expect(links).toHaveLength(12);
    expect(links.map(link => link[0])).toEqual(['無明', '行', '識', '名色', '六処', '触', '受', '愛', '取', '有', '生', '老死']);
  });
});
