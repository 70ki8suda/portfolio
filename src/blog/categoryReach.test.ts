import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { collectPosts } from './parsePost';
import { POST_CATEGORIES, filterByListGroup, listedPosts, postListGroup, listGroupFromSearch } from './posts';
import editorial from '../../content/graph-editorial.json';

const sources = Object.fromEntries(readdirSync('content/posts').filter(f => f.endsWith('.md')).map(f => [f, readFileSync(`content/posts/${f}`, 'utf8')]));
const all = collectPosts(sources, { includeDrafts: false });
const listed = listedPosts(all).map(p => ({ ...p, listGroup: postListGroup(p, (editorial.articles as Record<string, { category: string }>)[p.slug]?.category) }));

describe('every listed article can be reached from a top category tab', () => {
  it('appears under exactly one of the six categories, and the six together hold every listed article', () => {
    const seen = new Map<string, string[]>();
    for (const category of POST_CATEGORIES) {
      const group = listGroupFromSearch(category);
      for (const post of filterByListGroup(listed, group)) seen.set(post.slug, [...(seen.get(post.slug) ?? []), category]);
    }
    expect(listed.length).toBeGreaterThan(40);
    for (const post of listed) expect(seen.get(post.slug), post.slug).toHaveLength(1);
    expect(seen.size).toBe(listed.length);
  });

  it('keeps sub-articles out of the lists, on purpose', () => {
    const subs = all.filter(p => !listed.some(l => l.slug === p.slug));
    for (const sub of subs) expect(sub.parentArticle, sub.slug).toBeTruthy();
  });

  it('reads an unknown or default category from the URL as the default list', () => {
    expect(listGroupFromSearch('future-research')).toBeUndefined();
    expect(listGroupFromSearch('nope')).toBeUndefined();
    expect(listGroupFromSearch(['engineering'])).toBeUndefined();
    expect(listGroupFromSearch('current-economy')).toBe('current-economy');
  });
});
