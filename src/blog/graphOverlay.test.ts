import { describe, expect, it } from 'vitest';
import { applyGraphOverlay, claimSummarySource, isGraphOverlay, makeGraphLang, quoteKey, type GraphOverlay } from './graphOverlay';
import { paragraphHash } from './paragraphs';
import type { GraphData } from './graphTypes';

const payload = {
  articles: [{ slug: 'a', title: '日本語の題', tags: ['タグ', '別'], x: 0, y: 0 }],
  concepts: [
    { id: 'c1', label: '概念', group: '群', description: '説明' },
    { id: 'c2', label: '古い', group: '群', description: '説明' },
    { id: 'c3', label: '未訳' },
  ],
  nodes: [
    { id: 'a:p1', slug: 'a', anchor: 'p1', section: '節', kind: 'paragraph', order: 0, text: '本文', tags: ['c1'], context: '文脈', x: 0, y: 0 },
    { id: 'a:p2', slug: 'a', anchor: 'p2', section: '節', kind: 'paragraph', order: 1, text: '変わった本文', tags: ['c2'], context: '文脈', x: 1, y: 1 },
    { id: 'a:p3', slug: 'a', anchor: 'p3', section: '', kind: 'paragraph', order: 2, text: '訳なし', tags: [], x: 2, y: 2 },
  ],
} as unknown as GraphData;
const overlay: GraphOverlay = {
  version: 1, locale: 'en', tags: { タグ: 'tag' }, categories: {},
  articles: { a: { title: 'English title' }, ghost: { title: 'ignored' } },
  concepts: {
    c1: { label: 'Concept', group: 'Group', description: 'Desc', source: paragraphHash('概念\n群\n説明') },
    c2: { label: 'Old', group: 'Group', description: 'Desc', source: paragraphHash('前の版\n群\n説明') },
    ghost: { label: 'x', group: '', description: '', source: 'x' },
  },
  nodes: {
    'a:p1': { text: 'Body', context: 'Context', section: 'Section', source: paragraphHash('本文\n文脈\n節') },
    'a:p2': { text: 'Stale', context: '', section: '', source: paragraphHash('前の本文\n文脈\n節') },
    'x:p9': { text: 'ghost', context: '', section: '', source: 'x' },
  },
};

describe('applyGraphOverlay', () => {
  const frozen = structuredClone(payload);
  const { data, translated } = applyGraphOverlay(payload, overlay);
  it('substitutes fresh entries', () => {
    expect(data.nodes[0]).toMatchObject({ text: 'Body', context: 'Context', section: 'Section', id: 'a:p1', anchor: 'p1', tags: ['c1'] });
    expect(data.concepts[0]).toEqual({ id: 'c1', label: 'Concept', group: 'Group', description: 'Desc' });
    expect(data.articles[0]).toMatchObject({ title: 'English title', tags: ['tag', '別'] });
    expect([...translated.nodes]).toEqual(['a:p1']);
    expect([...translated.concepts]).toEqual(['c1']);
    expect([...translated.articles]).toEqual(['a']);
  });
  it('keeps Japanese for stale and missing entries and ignores unknown ids', () => {
    expect(data.nodes[1].text).toBe('変わった本文');
    expect(data.nodes[2].text).toBe('訳なし');
    expect(data.concepts[1].label).toBe('古い');
    expect(data.concepts[2]).toEqual({ id: 'c3', label: '未訳' });
    expect(data.nodes).toHaveLength(3);
    expect(data.concepts).toHaveLength(3);
  });
  it('does not mutate its input', () => { expect(payload).toEqual(frozen); expect(data).not.toBe(payload); });
  it('returns the payload untouched without an overlay', () => {
    expect(applyGraphOverlay(payload, null).data).toBe(payload);
    expect(applyGraphOverlay(payload, undefined).translated.nodes.size).toBe(0);
  });
  it('marks language per item on English pages only', () => {
    const en = makeGraphLang('en', translated);
    expect([en.node('a:p1'), en.node('a:p2'), en.concept('c1'), en.concept('c2'), en.article('a'), en.fixed]).toEqual([undefined, 'ja', undefined, 'ja', undefined, 'ja']);
    const ja = makeGraphLang('ja', translated);
    expect([ja.node('a:p2'), ja.fixed]).toEqual([undefined, undefined]);
  });
  it('validates the overlay shape', () => {
    expect(isGraphOverlay(overlay)).toBe(true);
    expect(isGraphOverlay({ version: 2 })).toBe(false);
    expect(isGraphOverlay(null)).toBe(false);
  });
});

describe('claim summaries and quotes', () => {
  const summary = (label: string) => ({
    label, speaker: '話者', conditions: ['条件'],
    evidence: [{ anchor: 'p-1', text: '段落の引用', kind: 'paragraph' as const }, { anchor: 'b-1', text: 'ブロックの引用', kind: 'block' as const, sourceHash: 'h'.repeat(64), startByte: 0, endByte: 9 }],
    relatedPoints: [{ text: '補足', speaker: '別の話者', conditions: ['別条件'], evidence: [{ anchor: 'p-2', text: '補足の引用' }] }],
  });
  const base = { claims: { version: 1, sources: {}, links: {}, baselineCount: 0, summaries: { 'a:c1': summary('主張1'), 'a:c2': summary('主張2'), 'a:c3': summary('主張3') } }, articles: [], concepts: [], nodes: [] } as unknown as GraphData;
  const en = (label: string, source: string, points = 1) => ({
    label, speaker: 'Speaker', conditions: ['Condition'], source,
    relatedPoints: Array.from({ length: points }, () => ({ text: 'Extra', speaker: 'Other', conditions: ['Other condition'] })),
  });
  const ov: GraphOverlay = { version: 1, locale: 'en', tags: {}, concepts: {}, articles: {}, nodes: {}, categories: {},
    claims: {
      'a:c1': en('Claim 1', claimSummarySource(base.claims!.summaries['a:c1'])),
      'a:c2': en('Claim 2', 'stale'),
      'a:c3': en('Claim 3', claimSummarySource(base.claims!.summaries['a:c3']), 2),
      ghost: en('x', 'x'),
    },
    quotes: { [quoteKey('段落の引用')]: 'Paragraph quote', [quoteKey('ブロックの引用')]: 'Block quote' } };
  const frozen = structuredClone(base);
  const out = applyGraphOverlay(base, ov);
  const sums = out.data.claims!.summaries;
  it('uses a fresh claim entry, including related points', () => {
    expect(sums['a:c1']).toMatchObject({ label: 'Claim 1', speaker: 'Speaker', conditions: ['Condition'] });
    expect(sums['a:c1'].relatedPoints![0]).toMatchObject({ text: 'Extra', speaker: 'Other', conditions: ['Other condition'] });
    expect(out.translated.claims.has('a:c1')).toBe(true);
    expect(makeGraphLang('en', out.translated).claim('a:c1')).toBeUndefined();
  });
  it('keeps Japanese for stale entries and related-point count mismatches', () => {
    for (const id of ['a:c2', 'a:c3']) {
      expect(sums[id]).toMatchObject({ label: id === 'a:c2' ? '主張2' : '主張3', speaker: '話者', conditions: ['条件'] });
      expect(sums[id].relatedPoints![0].text).toBe('補足');
      expect(makeGraphLang('en', out.translated).claim(id)).toBe('ja');
    }
  });
  it('replaces quotes by hash for paragraphs and blocks without touching anchor, kind or sourceHash', () => {
    const ev = sums['a:c1'].evidence;
    expect(ev[0]).toEqual({ anchor: 'p-1', text: 'Paragraph quote', kind: 'paragraph' });
    expect(ev[1]).toMatchObject({ anchor: 'b-1', kind: 'block', sourceHash: 'h'.repeat(64), startByte: 0, endByte: 9, text: 'Block quote' });
    const lang = makeGraphLang('en', out.translated);
    expect(lang.quote('Block quote')).toBeUndefined();
    expect(lang.quote('補足の引用')).toBe('ja');
    expect(sums['a:c1'].relatedPoints![0].evidence[0].text).toBe('補足の引用');
  });
  it('does not mutate its input', () => { expect(base).toEqual(frozen); });
});
