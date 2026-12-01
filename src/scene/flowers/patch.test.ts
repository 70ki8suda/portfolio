import {describe,expect,it} from 'vitest';
import {admit,BLOOM,createPatch,LIFE,layerAlpha,MAX_DESKTOP,MAX_MOBILE} from './patch';

describe('flower patch',()=>{
 it('is fully determined by its seed and stays inside its size limits',()=>{
  const a=createPatch(300,900,7,false,0),b=createPatch(300,900,7,false,0);
  expect(a).toEqual(b);
  expect(createPatch(300,900,8,false,0)).not.toEqual(a);
  expect(a.blades.length).toBeGreaterThanOrEqual(12);expect(a.blades.length).toBeLessThanOrEqual(20);
  expect(a.flowers.length).toBeGreaterThanOrEqual(40);expect(a.flowers.length).toBeLessThanOrEqual(56);
  // Flowers, not grass, are the subject: more of them than blades, and large enough to read as flowers.
  expect(a.flowers.length).toBeGreaterThan(a.blades.length*2);expect(Math.max(...a.flowers.map(f=>f.size))).toBeGreaterThan(7);
  expect(a.petals.length).toBeLessThanOrEqual(8);expect(a.motes.length).toBeLessThanOrEqual(10);
  expect(a.bokeh.length).toBeGreaterThanOrEqual(1);expect(a.bokeh.length).toBeLessThanOrEqual(3);
  // A wide, irregular ellipse: wider than tall, and nothing planted outside it.
  expect(a.rx).toBeGreaterThan(a.ry);expect(a.rx).toBeLessThanOrEqual(140);
  for(const f of a.flowers)expect((f.x/a.rx)**2+(f.y/a.ry)**2).toBeLessThanOrEqual(1.0001);
  // Flowers open after the grass, later the further out they are.
  const near=a.flowers.reduce((m,f)=>Math.hypot(f.x,f.y)<Math.hypot(m.x,m.y)?f:m),far=a.flowers.reduce((m,f)=>Math.hypot(f.x,f.y)>Math.hypot(m.x,m.y)?f:m);
  expect(near.delay).toBeLessThan(far.delay);expect(Math.min(...a.flowers.map(f=>f.delay))).toBeGreaterThanOrEqual(0.25);
  // Opening runs about 1.2 times faster than the first version (0.3–0.74s → 0.25–0.62s, each bloom 0.32s → 0.27s).
  expect(Math.max(...a.flowers.map(f=>f.delay))).toBeLessThanOrEqual(0.62);expect(BLOOM).toBeCloseTo(0.32/1.2,2);
 });
 it('is smaller and lighter on a phone',()=>{
  const m=createPatch(100,400,3,true,0);
  expect(m.rx).toBeLessThanOrEqual(105);expect(m.flowers.length).toBeLessThanOrEqual(38);expect(m.bokeh.length).toBeLessThanOrEqual(2);
 });
 it('keeps at most four patches on desktop and two on a phone by retiring the oldest quickly',()=>{
  let patches=[0,1,2,3].map(i=>createPatch(0,0,i,false,i*0.1));
  patches=admit(patches,createPatch(0,0,9,false,1),false,1);
  expect(patches.filter(p=>p.retireAt===undefined)).toHaveLength(MAX_DESKTOP);
  expect(patches[0].retireAt).toBe(1);
  let phone=[0,1].map(i=>createPatch(0,0,i,true,i*0.1));
  phone=admit(phone,createPatch(0,0,9,true,1),true,1);
  expect(phone.filter(p=>p.retireAt===undefined)).toHaveLength(MAX_MOBILE);
  // Finished and retired patches are dropped entirely.
  expect(admit(patches,createPatch(0,0,10,false,1+LIFE+1),false,1+LIFE+1).length).toBe(1);
 });
 it('fades the ground first and is gone at the end of its life',()=>{
  expect(layerAlpha('ground',0)).toBe(1);expect(layerAlpha('air',LIFE)).toBe(0);expect(layerAlpha('ground',LIFE)).toBe(0);
  expect(layerAlpha('ground',2.2)).toBeLessThan(layerAlpha('air',2.2));
  expect(layerAlpha('ground',1,0.9)).toBeLessThan(1);expect(layerAlpha('air',1.3,0.9)).toBe(0);
 });
});
