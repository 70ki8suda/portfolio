import {readFileSync} from 'node:fs';
import {afterAll,beforeAll,describe,expect,it} from 'vitest';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {d1Store,memoryStore,type InteractionStore,type StoredMarker} from './store.server';

const marker=(over:Partial<StoredMarker>={}):StoredMarker=>({id:'m1',slug:'a',anchor:'p-1',start:2,end:5,quote:'abc',prefix:'xx',suffix:'yy',sourceHash:'h',createdAt:1,...over});
let mf:Miniflare;
const stores:Record<string,()=>Promise<InteractionStore>>={
 memory:async()=>memoryStore(),
 d1:async()=>{
  const db=await mf.getD1Database('DB');
  await db.batch(['likes','markers','rate'].map(t=>db.prepare(`DELETE FROM ${t}`)));
  return d1Store(db);
 },
};
beforeAll(async()=>{
 mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:'export default {fetch(){return new Response("")}}',compatibilityDate:'2026-11-10',d1Databases:{DB:'interactions-test'}}));
 const db=await mf.getD1Database('DB');
 for(const sql of readFileSync('migrations/0001_article_interactions.sql','utf8').split(';').map(s=>s.trim()).filter(Boolean))await db.prepare(sql).run();
},30000);
afterAll(async()=>{await mf?.dispose();});

for(const [name,make] of Object.entries(stores))describe(`interaction store: ${name}`,()=>{
 it('keeps one like per reader and article, however often it is requested',async()=>{
  const s=await make();
  for(let i=0;i<3;i++)expect(await s.setLike('a','r1',true,1)).toBe(1);
  expect(await s.likeState('a','r1')).toEqual({likes:1,liked:true});
  expect(await s.setLike('a','r2',true,1)).toBe(2);
  expect(await s.likeState('a',null)).toEqual({likes:2,liked:false});
  expect(await s.likeState('b','r1')).toEqual({likes:0,liked:false});
  expect(await s.setLike('a','r1',false,1)).toBe(1);
  expect(await s.setLike('a','r1',false,1)).toBe(1);
  expect(await s.likeState('a','r1')).toEqual({likes:1,liked:false});
 });
 it('counts concurrent requests from one reader once',async()=>{
  const s=await make();
  await Promise.all(Array.from({length:10},()=>s.setLike('a','r1',true,1)));
  expect((await s.likeState('a','r1')).likes).toBe(1);
 });
 it('stores a marker range once and removes it by id within its article',async()=>{
  const s=await make();
  const first=await s.addMarker(marker());
  expect(await s.addMarker(marker({id:'m2'}))).toEqual(first);
  await s.addMarker(marker({id:'m3',start:6,end:8}));
  await s.addMarker(marker({id:'m4',slug:'b'}));
  expect((await s.markers('a')).map(m=>m.id).sort()).toEqual(['m1','m3']);
  await s.removeMarker('b','m1');
  expect((await s.markers('a')).length).toBe(2);
  await s.removeMarker('a','m1');
  expect((await s.markers('a')).map(m=>m.id)).toEqual(['m3']);
  expect((await s.markers('a'))[0]).toEqual(marker({id:'m3',start:6,end:8}));
 });
 it('limits hits per bucket until the bucket expires',async()=>{
  const s=await make();
  expect(await s.hit('k',2,100,10)).toBe(true);
  expect(await s.hit('k',2,100,11)).toBe(true);
  expect(await s.hit('k',2,100,12)).toBe(false);
  expect(await s.hit('other',2,100,12)).toBe(true);
  expect(await s.hit('k',2,300,200)).toBe(true);
 });
});
