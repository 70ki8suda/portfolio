import {describe,it,expect} from 'vitest';
import {parsePost} from './parsePost';
import {postListGroup,filterByListGroup,filterByTag,isGraphPost,toSummary,listGroupFromSearch,BLOG_CATEGORIES} from './posts';
const source=(category?:string,graph=false)=>`---\ntitle: Technical notes\ndate: 2026-11-15\nupdatedAt: 2026-11-15\ndescription: A test article.\ntags: [AIと社会]\ngraph: ${graph}\n${category===undefined?'':`category: ${category}\n`}---\nBody.\n`;
describe('listing categories are independent from graph editorial purpose',()=>{
 it('preserves absent metadata and legacy classifications',()=>{
  const p=parsePost('plain.md',source());expect(p).not.toHaveProperty('category');
  expect(postListGroup(p,'current-affairs')).toBe('current-economy');
  for(const c of ['long-term','curation','other',undefined])expect(postListGroup(p,c)).toBeUndefined();
 });
 it('validates explicit metadata and carries it to summaries',()=>{
  for(const category of ['engineering','future-research','current-economy','strategy-and-decisions','self-development','buddhism']){
   const p=parsePost('a.md',source(category));expect(toSummary(p).category).toBe(category);
   expect(postListGroup(p,'current-affairs')).toBe(category==='future-research'?undefined:category);
  }
  for(const value of ['tech','null','[engineering]','42','true','constructor'])expect(()=>parsePost('a.md',source(value))).toThrow('category');
 });
 it('partitions all three groups and combines topic filtering without opt-in inference',()=>{
  const posts=[undefined,'current-economy','engineering','strategy-and-decisions','self-development','buddhism'].map((c,i)=>{const p=parsePost(`p-${i}.md`,source(c,true));return {...p,listGroup:postListGroup(p)};});
  for(const c of [undefined,'current-economy','engineering','strategy-and-decisions','self-development','buddhism'] as const){const found=filterByListGroup(filterByTag(posts,'AIと社会'),c);expect(found).toHaveLength(1);expect(isGraphPost(found[0])).toBe(true);}
  const p=parsePost('technical.md',source('engineering'));expect(isGraphPost(p)).toBe(false);
  expect(isGraphPost({...p,graph:true,draft:true})).toBe(false);
 });
 it('labels the strategy category and accepts only known list groups from the URL',()=>{
  expect(BLOG_CATEGORIES.find(c=>c.key==='strategy-and-decisions')?.label).toBe('戦略と意思決定');
  expect(BLOG_CATEGORIES.find(c=>c.key==='self-development')?.label).toBe('自己啓発');
  expect(BLOG_CATEGORIES.find(c=>c.key==='buddhism')?.label).toBe('仏教');
  expect(BLOG_CATEGORIES.find(c=>c.key==='future-research')?.label).toBe('社会哲学・未来構想');
  for(const c of ['current-economy','engineering','strategy-and-decisions','self-development','buddhism'])expect(listGroupFromSearch(c)).toBe(c);
  for(const v of ['future-research','tech','',undefined,42,'constructor'])expect(listGroupFromSearch(v)).toBeUndefined();
 });
});
