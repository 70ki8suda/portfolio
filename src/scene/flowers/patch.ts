/** One bloom: grass first, then flowers opening outward, then petals drifting off. Times in seconds. */
export const LIFE=2.85,FADE_FROM=1.85,RETIRE=0.35,MAX_DESKTOP=4,MAX_MOBILE=2;
/** Seconds one flower takes to open. */
export const BLOOM=0.32/1.2;
export const GRASS=['#a9be96','#7f9f74','#607d5b'] as const;
export const BLOOMS=[['#fbf9f3','#d4a84f'],['#dfc064','#cfa648'],['#d89ca3','#c5828b'],['#7aa3ba','#55849e']] as const;
export interface Blade {x:number;y:number;lean:number;height:number;color:number;delay:number}
export interface Flower {x:number;y:number;size:number;kind:0|1|2;hue:number;turn:number;delay:number;sway:number}
export interface Petal {x:number;y:number;vx:number;vy:number;size:number;hue:number;spin:number;delay:number}
export interface Mote {x:number;y:number;vx:number;vy:number;size:number;delay:number}
export interface Bokeh {y:number;from:number;to:number;arc:number;size:number;hue:number;alpha:number;delay:number}
export interface Patch {
 x:number;y:number;born:number;rx:number;ry:number;tilt:number;retireAt?:number;
 blades:Blade[];flowers:Flower[];petals:Petal[];motes:Mote[];bokeh:Bokeh[];wind:{turn:number;radius:number;delay:number}[];
}
function random(seed:number){let a=(seed*2654435761)>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
/** `x`,`y` are page coordinates of the click; everything inside is relative to them. */
export function createPatch(x:number,y:number,seed:number,mobile:boolean,born:number):Patch {
 const r=random(seed),between=(a:number,b:number)=>a+(b-a)*r(),count=(a:number,b:number)=>Math.round(between(a,b));
 const rx=mobile?between(80,105):between(110,140),ry=rx*between(0.56,0.7);
 // Denser toward the middle, never outside the ellipse.
 const spot=(spread=1)=>{const angle=between(0,Math.PI*2),d=Math.pow(r(),0.75)*spread;return {x:Math.cos(angle)*rx*d,y:Math.sin(angle)*ry*d,d};};
 const blades=Array.from({length:count(12,mobile?16:20)},():Blade=>{const s=spot(0.96);return {x:s.x,y:s.y,lean:between(-0.5,0.5)+s.x/rx*0.45,height:between(8,15)*(1.15-s.d*0.35),color:Math.floor(r()*3),delay:0.08+s.d*0.22};});
 const flowers=Array.from({length:count(mobile?30:40,mobile?38:56)},():Flower=>{
  const s=spot(0.98),pick=r();
  return {x:s.x,y:s.y,size:between(4.6,8.6)*(1.1-s.d*0.3),kind:pick<0.55?0:pick<0.88?1:2,hue:pick<0.42?0:Math.floor(between(0,4))as number,turn:between(0,Math.PI*2),delay:0.25+s.d*0.33+r()*0.03,sway:between(0,Math.PI*2)};
 }).map(f=>({...f,hue:Math.min(3,f.hue)}));
 const petals=Array.from({length:count(6,8)},():Petal=>{const s=spot(0.6);return {x:s.x,y:s.y,vx:between(-34,34)+s.x*0.25,vy:between(-62,-30),size:between(3,5.5),hue:Math.floor(r()*4),spin:between(-3,3),delay:between(0.65,1.0)};});
 const motes=Array.from({length:count(8,10)},():Mote=>{const s=spot(0.7);return {x:s.x,y:s.y,vx:between(-16,16),vy:between(-44,-18),size:between(0.9,1.8),delay:between(0.5,1.1)};});
 const bokeh=Array.from({length:count(1,mobile?2:3)},():Bokeh=>{const left=r()<0.5,far=rx*between(1.1,1.7);return {y:between(-ry*1.5,ry*0.4),from:left?-far:far,to:left?far:-far,arc:between(-26,26),size:between(13,22),hue:r()<0.5?3:1,alpha:between(0.16,0.26),delay:between(0.65,0.9)};});
 const wind=Array.from({length:count(1,2)},()=>({turn:between(0,Math.PI*2),radius:between(0.55,0.9),delay:between(0.15,0.25)}));
 return {x,y,born,rx,ry,tilt:between(-0.12,0.12),blades,flowers,petals,motes,bokeh,wind};
}
/** Adds a patch, retiring the oldest when over the limit and dropping the ones that are over. */
export function admit(patches:Patch[],next:Patch,mobile:boolean,now:number):Patch[] {
 const alive=patches.filter(p=>now-p.born<LIFE&&(p.retireAt===undefined||now-p.retireAt<RETIRE));
 const limit=mobile?MAX_MOBILE:MAX_DESKTOP,active=alive.filter(p=>p.retireAt===undefined);
 for(const old of active.slice(0,Math.max(0,active.length+1-limit)))old.retireAt=now;
 return [...alive,next];
}
/** Opacity of a layer at age `t`; the ground leaves before what is in the air. `retired` is seconds since retirement. */
export function layerAlpha(layer:'ground'|'air',t:number,retired?:number):number {
 const start=layer==='ground'?FADE_FROM:FADE_FROM+0.25,span=LIFE-start;
 const life=t<=start?1:Math.max(0,1-(t-start)/span);
 const cut=retired===undefined?1:Math.max(0,1-retired/RETIRE);
 return Math.max(0,Math.min(1,life*life*(3-2*life)))*cut;
}
