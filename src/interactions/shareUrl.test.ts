import {describe,expect,it} from 'vitest';
import {xShareUrl} from './shareUrl';
describe('X share intent',()=>{
 it('carries only the title and canonical URL, safely encoded',()=>{
  const url=new URL(xShareUrl('A & B「題」#1 100%','https://70ki8suda.com/knowdes/x?y=1'));
  expect(url.origin+url.pathname).toBe('https://x.com/intent/post');
  expect([...url.searchParams.keys()]).toEqual(['text','url']);
  expect(url.searchParams.get('text')).toBe('A & B「題」#1 100%');
  expect(url.searchParams.get('url')).toBe('https://70ki8suda.com/knowdes/x?y=1');
 });
 it('carries a localized canonical URL unchanged',()=>{
  const url=new URL(xShareUrl('Title','https://70ki8suda.com/en/knowdes/x'));
  expect(url.searchParams.get('url')).toBe('https://70ki8suda.com/en/knowdes/x');
 });
});
