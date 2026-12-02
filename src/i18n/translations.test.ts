import { describe, expect, it } from 'vitest';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import type { Root } from 'mdast';
import { extractParagraphs } from '../blog/paragraphs';
import { parsePost } from '../blog/parsePost';
import { alignTranslation, bodyStructure, checkAlignment, localizePost, parseTranslation, sha256Hex, TranslationError } from './translations';

const jaSource = `---
title: "原題"
date: "2026-01-02"
description: "原文の説明"
tags: [仏教]
series: "連載"
seriesOrder: 1
---

最初の段落です。

## 見出し {#first}

> 引用の段落です。

- リストは段落ではない

二つ目の段落で、[別記事](/knowdes/other#p-0123456789abcdef)へリンクします。
`;
const enBody = `
This is the first paragraph.

## Heading {#first}

> A quoted paragraph.

- Lists are not paragraphs

The second paragraph links to [another post](/knowdes/other#p-0123456789abcdef).
`;
const translation = (hash: string, body = enBody, extra = '') => `---
translationOf: "sample"
sourceHash: "${hash}"
title: "Original title"
description: "Description"
series: "Series"${extra}
---
${body}`;

describe('parseTranslation', () => {
  it('accepts only the contract fields', async () => {
    const hash = await sha256Hex(jaSource);
    const t = parseTranslation('content/i18n/en/posts/sample.md', translation(hash));
    expect(t).toMatchObject({ slug: 'sample', sourceHash: hash, title: 'Original title', series: 'Series' });
    expect(() => parseTranslation('x/sample.md', translation(hash, enBody, '\ntags: [a]'))).toThrow(/not allowed.*tags/);
    expect(() => parseTranslation('x/other.md', translation(hash))).toThrow(/translationOf must be "other"/);
    expect(() => parseTranslation('x/sample.md', translation('abc'))).toThrow(TranslationError);
  });
});

describe('alignment', () => {
  it('matches paragraphs, quote kinds and heading ids', () => {
    const post = parsePost('content/posts/sample.md', jaSource);
    expect(checkAlignment(post.body, enBody)).toEqual([]);
    expect(checkAlignment(post.body, enBody.replace('This is the first paragraph.', 'One.\n\nTwo.'))[0]).toMatch(/paragraph count 4, source has 3/);
    expect(checkAlignment(post.body, enBody.replace('{#first}', '{#one}'))[0]).toMatch(/heading ids/);
    expect(checkAlignment(post.body, enBody.replace('> A quoted', 'A quoted'))[0]).toMatch(/paragraph 2 is a paragraph, source has a quote/);
  });
});

describe('localizePost', () => {
  it('uses a fresh aligned translation and keeps the source anchors', async () => {
    const post = parsePost('content/posts/sample.md', jaSource);
    const hash = await sha256Hex(jaSource);
    const result = localizePost(post, hash, parseTranslation('x/sample.md', translation(hash)));
    expect(result.status).toBe('translated');
    expect(result.post).toMatchObject({ lang: 'en', title: 'Original title', series: { name: 'Series', order: 1 }, tags: ['仏教'], date: '2026-01-02' });
    expect(result.sourceAnchors).toEqual(bodyStructure(post.body).anchors);
    const tree = unified().use(remarkParse).use(remarkGfm).parse(result.post.body) as Root;
    expect(extractParagraphs(tree, true, result.sourceAnchors).map(p => p.anchor)).toEqual(result.sourceAnchors);
  });
  it('takes a precomputed alignment without parsing, and falls back to the original when none is on record', async () => {
    const post = parsePost('content/posts/sample.md', jaSource);
    const hash = await sha256Hex(jaSource);
    const t = parseTranslation('x/sample.md', translation(hash));
    const recorded = alignTranslation(post.body, t.body);
    expect(localizePost(post, hash, t, () => recorded)).toMatchObject({ status: 'translated', sourceAnchors: recorded.anchors });
    const none = localizePost(post, hash, t, () => undefined);
    expect(none.status).toBe('stale');
    expect(none.post).toBe(post);
    expect(localizePost(post, hash, t, () => ({ anchors: [], problems: ['x'] })).status).toBe('misaligned');
  });
  it('falls back to the original when missing, stale or misaligned', async () => {
    const post = parsePost('content/posts/sample.md', jaSource);
    const hash = await sha256Hex(jaSource);
    expect(localizePost(post, hash, undefined)).toMatchObject({ status: 'missing', post: { lang: 'ja', title: '原題' } });
    expect(localizePost(post, hash, parseTranslation('x/sample.md', translation('0'.repeat(64))))).toMatchObject({ status: 'stale', post: { lang: 'ja' } });
    expect(localizePost(post, hash, parseTranslation('x/sample.md', translation(hash, 'Only one.')))).toMatchObject({ status: 'misaligned', post: { lang: 'ja' } });
  });
});
