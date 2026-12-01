import { describe, expect, it, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { collectPosts } from './parsePost';
import { postListGroup, collectTags, filterByTag, filterByListGroup, isLegacyTag, listedPosts } from './posts';
import editorial from '../../content/graph-editorial.json';
const sources = Object.fromEntries(readdirSync('content/posts').filter(f=>f.endsWith('.md')).map(f=>[f,readFileSync(`content/posts/${f}`,'utf8')]));
const allPosts = collectPosts(sources, {includeDrafts:false});
const posts = listedPosts(allPosts).map(p=>({...p,listGroup:postListGroup(p,(editorial.articles as Record<string,{category:string}>)[p.slug]?.category)}));
describe('topic and editorial listing filters',()=>{
 it('partitions the three current economy articles and keeps music in essays',()=>{
  const economy=filterByListGroup(posts,'current-economy'),essays=filterByListGroup(posts),engineering=filterByListGroup(posts,'engineering'),strategy=filterByListGroup(posts,'strategy-and-decisions'),self=filterByListGroup(posts,'self-development');
  expect(economy.map(p=>p.slug).sort()).toEqual(['anthropic-financials-and-valuation','dalio-ai-bubble-and-japan-economy','memory-stocks-cycle-and-valuation']);
  expect(essays.some(p=>p.slug==='solarpunk-three-tracks')).toBe(true);
  expect(new Set([...essays,...economy,...engineering,...strategy,...self].map(p=>p.slug)).size).toBe(posts.length);
  expect(self.map(p=>p.slug).sort()).toEqual(['crossing-fields-leonardo-kukai-franklin','dan-koe-fix-your-life-in-one-day','dan-koe-multiple-interests','maxwell-daily-reader']);
  expect(self.every(p=>p.graph===false)).toBe(true);
  expect(strategy.map(p=>p.slug)).toEqual(['game-theory-economic-behavior']);
  expect(strategy[0].graph).toBe(true);
  expect(essays.some(p=>economy.includes(p)||engineering.includes(p)||strategy.includes(p)||self.includes(p))).toBe(false);
  expect(engineering.map(p=>p.slug).sort()).toEqual(['agent-design-and-evals','agent-design-first-agent-to-multi-agent','agent-engineering-setup','agent-work-and-verification','ai-formal-verification','harness-loop-graph-engineering','ontology-for-ai-workflows']);
  expect(engineering.some(p=>economy.includes(p))).toBe(false);
 });
 it('keeps equally frequent Japanese tags in the same order on server and browser',()=>{
  const tied=[{...posts[0],tags:['権力の分散','手入れと維持']}];
  const before=collectTags(tied);
  const locale=vi.spyOn(String.prototype,'localeCompare').mockImplementation(function(this:string,other:string){return new Intl.Collator('ja').compare(this.toString(),other);});
  try { expect(collectTags(tied)).toEqual(before); } finally { locale.mockRestore(); }
 });
 it('provides twenty-three topics without broad name-only tags and preserves old URLs',()=>{
  expect(collectTags(posts)).toHaveLength(23);
  expect(filterByTag(posts,'ゲーム理論').map(p=>p.slug)).toEqual(['game-theory-economic-behavior']);
  expect(filterByListGroup(filterByTag(posts,'意識と実在')).map(p=>p.slug)).toEqual(['quantum-consciousness-simulation']);
  expect(collectTags(posts)).not.toContain('Garys Economics');
  expect(filterByTag(posts,'Garys Economics').map(p=>p.slug)).toEqual(['garys-economics-guide']);
  expect(isLegacyTag('Garys Economics')).toBe(true);
  expect(filterByTag(posts,'nothing-here')).toEqual([]);
  for (const inherited of ['constructor','toString','__proto__']) {
   expect(filterByTag(posts,inherited)).toEqual([]);
   expect(isLegacyTag(inherited)).toBe(false);
  }
  expect(filterByTag(posts,'地方分散').map(p=>p.slug)).toEqual(['kazenotani-and-matagi-drive']);
 });
 it('combines categories with current and legacy topics without changing graph eligibility',()=>{
  expect(filterByListGroup(filterByTag(posts,'AI投資'))).toEqual([]);
  expect(filterByListGroup(filterByTag(posts,'AI投資'),'current-economy')).toHaveLength(3);
  expect(filterByListGroup(filterByTag(posts,'株式市場'),'current-economy')).toHaveLength(3);
  expect(filterByListGroup(posts,'current-economy').every(p=>p.graph===false)).toBe(true);
  expect(filterByTag(posts,'成長と限界')).toHaveLength(2);
  expect(filterByTag(posts,'労働と余暇')).toHaveLength(11);
  expect(posts.some(p=>p.slug==='bullshit-jobs-value-pay')).toBe(false);
  expect(allPosts.find(p=>p.slug==='bullshit-jobs-value-pay')?.graph).toBe(true);
  expect(posts.some(p=>p.slug==='essential-work-rents-and-abundance')).toBe(false);
 });
});
