import {useEffect,useRef} from 'react';
import {admit,BLOOM,BLOOMS,createPatch,GRASS,layerAlpha,LIFE,RETIRE,type Patch} from '../scene/flowers/patch';

const BLOCKED='a,button,input,textarea,select,summary,label,[role="button"],[role="dialog"],[contenteditable],[tabindex]:not([tabindex="-1"]),canvas,svg,img,picture,figure,video,audio,dialog,iframe,[data-no-bloom]';
const ease=(v:number)=>{const t=Math.max(0,Math.min(1,v));return 1-(1-t)**3;};
/** Opens slightly past full size and settles. */
const pop=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t<0.7?ease(t/0.7)*1.08:1.08-0.08*((t-0.7)/0.3);};

/** True when the point is on rendered text of the element that was clicked, not on its empty space. */
function onText(target:Element,x:number,y:number){
 const range=document.createRange();
 for(const node of target.childNodes){
  if(node.nodeType!==Node.TEXT_NODE||!node.textContent?.trim())continue;
  range.selectNodeContents(node);
  for(const rect of range.getClientRects())if(x>=rect.left-2&&x<=rect.right+2&&y>=rect.top-2&&y<=rect.bottom+2)return true;
 }
 return false;
}
/** Only bare background outside the hero: never a control, media, text, a selection or a drag. */
export function canBloom(event:MouseEvent,down:{x:number;y:number}|null){
 const target=event.target;
 if(!(target instanceof Element)||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return false;
 if(down&&Math.hypot(event.clientX-down.x,event.clientY-down.y)>6)return false;
 if(target.closest('#top')||target.closest(BLOCKED)||document.querySelector('dialog[open]'))return false;
 if(!window.getSelection()?.isCollapsed)return false;
 return !onText(target,event.clientX,event.clientY);
}

function soft(color:string,size:number){
 const sprite=document.createElement('canvas');sprite.width=sprite.height=size*2;
 const c=sprite.getContext('2d')!,g=c.createRadialGradient(size,size,0,size,size,size);
 g.addColorStop(0,color);g.addColorStop(0.45,color+'b0');g.addColorStop(1,color+'00');
 c.fillStyle=g;c.beginPath();c.ellipse(size,size,size,size*0.62,0,0,Math.PI*2);c.fill();
 return sprite;
}
function drawPatch(c:CanvasRenderingContext2D,p:Patch,now:number,sprites:HTMLCanvasElement[]){
 const t=now-p.born,retired=p.retireAt===undefined?undefined:now-p.retireAt;
 const ground=layerAlpha('ground',t,retired),air=layerAlpha('air',t,retired);
 c.save();c.translate(p.x-window.scrollX,p.y-window.scrollY);
 // The first wash of green that the grass grows out of.
 const wash=ease(t/0.55);
 c.save();c.rotate(p.tilt);c.scale(1,p.ry/p.rx);
 const g=c.createRadialGradient(0,0,0,0,0,p.rx*(0.3+0.7*wash));
 g.addColorStop(0,'rgba(196,208,160,.24)');g.addColorStop(0.6,'rgba(160,186,140,.12)');g.addColorStop(1,'rgba(127,159,116,0)');
 c.globalAlpha=ground*Math.min(1,t/0.18);c.fillStyle=g;c.beginPath();c.arc(0,0,p.rx,0,Math.PI*2);c.fill();c.restore();
 c.lineCap='round';
 for(const w of p.wind){
  const k=(t-w.delay)/0.3;if(k<=0||k>=1)continue;
  c.globalAlpha=ground*0.35*Math.sin(k*Math.PI);c.strokeStyle='#cfae58';c.lineWidth=0.8;
  c.beginPath();c.ellipse(0,0,p.rx*w.radius*(0.6+k*0.5),p.ry*w.radius*(0.6+k*0.5),p.tilt,w.turn+k*0.5,w.turn+k*0.5+0.7);c.stroke();
 }
 for(const b of p.blades){
  const k=ease((t-b.delay)/0.34);if(k<=0)continue;
  const sway=Math.sin(t*2.1+b.x*0.05)*1.6,h=b.height*k;
  c.globalAlpha=ground*0.5;c.strokeStyle=GRASS[b.color];c.lineWidth=1.1;
  c.beginPath();c.moveTo(b.x,b.y);c.quadraticCurveTo(b.x+b.lean*h*0.4,b.y-h*0.6,b.x+b.lean*h+sway,b.y-h);c.stroke();
 }
 for(const f of p.flowers){
  const k=pop((t-f.delay)/BLOOM);if(k<=0)continue;
  const [petal,deep]=BLOOMS[f.hue],size=f.size*k,sway=Math.sin(t*1.8+f.sway)*0.9;
  c.save();c.translate(f.x+sway,f.y-2);c.rotate(f.turn+Math.sin(t*1.3+f.sway)*0.06);c.globalAlpha=ground*0.92;
  if(f.kind===2){c.fillStyle=deep;for(let i=0;i<3;i++){c.beginPath();c.arc(Math.cos(i*2.1)*size*0.5,Math.sin(i*2.1)*size*0.5,size*0.26,0,Math.PI*2);c.fill();}}
  else{
   const n=f.kind===0?5:8,reach=size*(f.kind===0?0.62:0.7),wide=size*(f.kind===0?0.42:0.24);
   c.fillStyle=petal;c.strokeStyle=f.hue===0?'rgba(140,128,96,.42)':deep;c.lineWidth=0.5;
   for(let i=0;i<n;i++){c.save();c.rotate(i*Math.PI*2/n);c.beginPath();c.ellipse(reach,0,reach*0.72,wide,0,0,Math.PI*2);c.fill();c.stroke();c.restore();}
   c.fillStyle=f.hue===0?'#d4a84f':f.hue===1?'#a9793a':'#f2e3b0';c.beginPath();c.arc(0,0,size*0.26,0,Math.PI*2);c.fill();
  }
  c.restore();
 }
 for(const m of p.motes){
  const s=t-m.delay;if(s<=0)continue;
  c.globalAlpha=air*0.7*Math.min(1,s/0.2);c.fillStyle='#cfae58';
  c.beginPath();c.arc(m.x+m.vx*s+Math.sin(s*3+m.x)*4,m.y+m.vy*s,m.size,0,Math.PI*2);c.fill();
 }
 for(const q of p.petals){
  const s=t-q.delay;if(s<=0)continue;
  c.save();c.translate(q.x+q.vx*s+Math.sin(s*2.4+q.x)*7,q.y+q.vy*s+s*s*9);c.rotate(q.spin*s);
  c.globalAlpha=air*0.85*Math.min(1,s/0.2);c.fillStyle=BLOOMS[q.hue][0];c.strokeStyle=BLOOMS[q.hue][1];c.lineWidth=0.4;
  c.beginPath();c.ellipse(0,0,q.size,q.size*0.55*Math.abs(Math.cos(s*2.2+q.spin))+0.6,0,0,Math.PI*2);c.fill();c.stroke();c.restore();
 }
 // A few large, out-of-focus petals crossing in front: faint, so text under them stays readable.
 for(const b of p.bokeh){
  const k=(t-b.delay)/(LIFE-b.delay-0.15);if(k<=0||k>=1)continue;
  const sprite=sprites[b.hue===3?0:1],scale=b.size/(sprite.width/2);
  c.save();c.translate(b.from+(b.to-b.from)*k,b.y+Math.sin(k*Math.PI)*b.arc);c.rotate(k*1.4);c.scale(scale,scale);
  c.globalAlpha=air*b.alpha*Math.sin(k*Math.PI);c.drawImage(sprite,-sprite.width/2,-sprite.height/2);c.restore();
 }
 c.restore();
}

/** A full-viewport layer that never takes input. It draws only while a bloom is alive. */
export function FlowerField({disabled}:{disabled:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const element=canvas.current,c=element?.getContext('2d');if(disabled||!element||!c)return;
  const sprites=[soft('#7aa3ba',48),soft('#dfc064',48)];
  let patches:Patch[]=[],frame=0,seed=(Date.now()%100000)|0,down:{x:number;y:number}|null=null;
  const now=()=>performance.now()/1000;
  const size=()=>{const ratio=Math.min(window.devicePixelRatio||1,2);element.width=Math.round(window.innerWidth*ratio);element.height=Math.round(window.innerHeight*ratio);c.setTransform(ratio,0,0,ratio,0,0);};
  const draw=()=>{
   frame=0;const time=now();
   patches=patches.filter(p=>time-p.born<LIFE&&(p.retireAt===undefined||time-p.retireAt<RETIRE));
   c.clearRect(0,0,window.innerWidth,window.innerHeight);
   for(const p of patches)drawPatch(c,p,time,sprites);
   element.dataset.patches=String(patches.length);
   if(patches.length&&!document.hidden)frame=requestAnimationFrame(draw);
  };
  const start=()=>{if(!frame&&patches.length&&!document.hidden)frame=requestAnimationFrame(draw);};
  const onDown=(event:PointerEvent)=>{down={x:event.clientX,y:event.clientY};};
  const onClick=(event:MouseEvent)=>{
   const pressed=down;down=null;
   if(!canBloom(event,pressed))return;
   const mobile=window.innerWidth<=680;
   patches=admit(patches,createPatch(event.pageX,event.pageY,seed++,mobile,now()),mobile,now());
   element.dataset.blooms=String(Number(element.dataset.blooms??0)+1);
   start();
  };
  size();
  window.addEventListener('resize',size);document.addEventListener('pointerdown',onDown,{passive:true});document.addEventListener('click',onClick);document.addEventListener('visibilitychange',start);
  return()=>{
   cancelAnimationFrame(frame);patches=[];c.clearRect(0,0,element.width,element.height);
   window.removeEventListener('resize',size);document.removeEventListener('pointerdown',onDown);document.removeEventListener('click',onClick);document.removeEventListener('visibilitychange',start);
  };
 },[disabled]);
 if(disabled)return null;
 return <canvas ref={canvas} aria-hidden="true" data-flower-field data-snapshot="2d" data-blooms="0" data-patches="0" style={{position:'fixed',inset:0,width:'100vw',height:'100dvh',pointerEvents:'none',zIndex:40}} />;
}
