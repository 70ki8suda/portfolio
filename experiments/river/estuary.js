import * as T from 'three'
import {balconyGarden} from './crowns.js'

// Extruded annular sections: outside skin, shadow reveal, ledge and soffit
// each have their own profile, instead of a tube wrapped around a slab.
export function buildEstuary(put,shapes,{white,glass,steel,wood,light,chrome}){
 const garden=balconyGarden(put,shapes)
 const cx=-49,cy=21,cz=-47
 const metal=0xc3b59e
 const shadow=0x383830
 const parapet=0xdfd8c6
 const tau=2*Math.PI
 function hoop(name,inner,outer,z,depth,color){
  const profile=[[inner,0],[outer,0],[outer,depth],[inner,depth],[inner,0]]
  const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),144)
  // Lathe winds around Y and reverses its normal on the inner face.
  g.rotateX(Math.PI/2)
  shapes[name]=g
  put(color,cx,cy,cz+z,1,1,1,0,name)
 }
 hoop('outerShell',18.23,18.39,-2.92,5.84,metal)
 // The outer girder runs in front of the balcony line. Short transverse
 // beams tie it into the occupied floors on either side of the opening.
 hoop('girder',18.02,18.4,4.13,.34,parapet)
 hoop('bronzeEdge',18.03,18.11,4.48,.05,metal)
 hoop('clerestory',17.54,18.02,4.19,.11,glass)
 hoop('lining',15.98,16.12,-2.62,5.24,0x938372)
 for(let i=0;i<10;i++){
  hoop('seam'+i,15.945,16,-2.41+.53*i,.039,steel)
 }
 hoop('bridgeGlass',16.11,18.25,-2.03,4.06,glass)
 for(const side of [-1,1]){
  hoop('rim'+side,18.13,18.54,side*2.93-.11,.22,white)
  hoop('sill'+side,15.44,15.84,side*2.89-.13,.26,white)
  hoop('inset'+side,15.86,16.11,side*2.6-.18,.36,steel)
  hoop('drip'+side,15.76,15.84,side*2.46-.04,.08,light)
 }
 hoop('rail',15.57,15.7,-.17,.34,chrome)
 for(let i=0;i<96;i++){
  const a=i*tau/96
  function band(r,z,w,h,d,color){
   put(color,cx+r*Math.cos(a),cy+r*Math.sin(a),cz+z,w,h,d,a)
  }
  const truss=i%4===0
  band(17.16,0,2.24,truss?.21:.064,truss?5.79:4.69,truss?parapet:chrome)
  if(truss){
   band(15.77,0,.55,.16,5.72,parapet)
   band(18.19,3.53,.3,.18,1.43,metal)
  }
  if(i%4===1)band(16.86,2.07,1.3,.72,.08,0xc4975f)
  if(i%4===2)band(16.26,2.17,.047,.92,.18,light)
 }
 // The occupied wings have level floors. Their setback follows the inside
 // of the arch, leaving an uninterrupted view through the crown.
 function terrace(side,k){
  const floor=4.47+k*2.96
  const mid=floor+1.48
  const offset=Math.sqrt(17**2-(mid-cy)**2)
  const x=cx+side*(offset+.16), z=cz-2.73
  const w=side>0?8.36+Math.cos(k*.87):6.71
  const depth=9.4+Math.sin(k*.88)
  const right=x+w/2,front=z+depth/2
  put(glass,x,mid,z,w,2.86,depth)
  // A continuous core carries the taller stack where balconies step out over the river.
  if(side>0){
   put(0x928574,cx+13.33,mid,z-2.6,3.32,3,4.53)
   // Timber fins carry the balcony rhythm across the exposed service core.
   if(k===0)for(let n=0;n<22;n++)
    put(wood,cx+15.05,mid,z-4.76+n*.205,.16,2.76,.076)
   put(wood,cx+14.48,mid,z-4.9,.39,2.98,.66)
  }
  put(shadow,x,floor+2.76,z,w+.85,.148,depth+.85)
  put(parapet,x,floor+2.96,z,w+2.71,.17,depth+2.77)
  put(wood,x,floor+2.86,z,w+2.49,.067,depth+2.53)
  put(white,right+1.07,floor+.2,z,.26,.26,depth+2.32)
  put(white,x,floor+.2,front+1.1,w+2.4,.26,.26)
  put(steel,right+1.14,floor+.9,z,.074,.064,depth+2.33)
  put(steel,x,floor+.9,front+1.13,w+2.26,.065,.072)
  for(let i=0;i<=6;i++){
   const t=i/6-.5
   put(chrome,right+.02,mid,z+t*depth,.14,2.85,.074)
   put(chrome,x+t*w,mid,front+.02,.074,2.85,.13)
   put(chrome,right+1.14,floor+.46,z+t*(depth+2.29),.05,.89,.046)
   put(chrome,x+t*(w+2.28),floor+.46,front+1.12,.046,.89,.05)
   if(i===6)continue
   if((i+2*k)%5<3)garden(right+1.13,floor+.39,z+(t+1/12)*depth,Math.PI/2)
   if((i+3*k)%5<2)garden(x+(t+1/12)*w,floor+.39,front+1.09)
   if((k*7+i)%5===1)for(let n=0;n<7;n++)
    put(wood,right+.085,mid,z+(t+(n+1)/48)*depth,.13,2.61,.071,0,'box',.38)
  }
  if(k%3===0)put(light,right+.51,floor+2.78,z,.044,.06,depth*.7)
 }
 for(let k=0;k<8;k++)terrace(1,k)
 for(let k=0;k<3;k++)terrace(-1,k)

 // Continuous flood wall with a water stair in front of the glazed concourse.
 put(0x726959,cx,-.14,cz-2,31,1.58,18)
 put(0x857968,cx,-.45,cz-2,32.1,1.06,18.65)
 put(steel,cx,.62,cz-2,31.3,.27,18.3)
 put(glass,cx,2.54,cz-2,28.5,3.61,13.52)
 put(shadow,cx,4.14,cz-2,30,.39,15)
 for(let i=0;i<16;i++){
  put(steel,cx-13.89+i*1.84,2.49,cz+4.84,.084,3.55,.12)
 }
 put(parapet,cx,4.42,cz-2,32,.32,16.88)
 put(light,cx,4.11,cz+5.66,25,.084,.08)
 for(let i=-6;i<=6;i++){
  put(metal,cx+i*2.34,2.54,cz+5.34,.26,3.64,.39)
  if(Math.abs(i)>2)put(steel,cx+i*2.34,1.32,cz+6.81,.057,1.14,.057)
 }
 for(const side of [-1,1])put(chrome,cx+side*9.56,1.88,cz+6.81,9.01,.086,.081)
 for(let i=0;i<12;i++){
  const x=cx-12.86+i*2.34
  put(i%3===0?0xf3c486:wood,x,2.55,cz+4.89,.58,2.87,.16)
  put(light,x,3.93,cz+5.45,1.95,.042,.052)
 }
 for(let i=0;i<15;i++){
  const x=cx-13.6+i*1.94
  garden(x,.85,cz-10.84,Math.PI)
  if(i%3!==1)garden(cx+15.58,.91,cz-10.78+1.18*i,Math.PI/2)
  put(metal,x,2.52,cz-8.93,.21,3.48,.26)
 }
 for(let i=0;i<9;i++){
  put(0xb7aa95,cx,.64-i*.18,cz+7.29+i*.39,10,.2,.42)
  put(metal,cx+14.66,2.52,cz+4.66-i*1.64,.34,3.55,.18)
 }
 for(const side of [-1,1]){
  for(let i=0;i<18;i++){
   const x=cx+side*(5.7+i*.54)
   put(0x736e54,x,-.38,cz+7.82,1.31,1.84+.41*Math.sin(i),2.91,i,'rock',i)
   if(i%3===1)garden(x,.88,cz+7.7)
   if(i%4===1)garden(x,4.83,cz+6.1)
  }
 }
 // Bridge to the inner platform; the adjacent through track stays clear.
 put(steel,-33.46,1.32,cz-3,3.04,.28,15)
 for(const t of [-9,-4,1]){
  put(parapet,-34.32,2.8,cz+t,.23,2.75,.26)
  put(parapet,-34.4,.05,cz+t,.42,2.66,.67)
 }
 put(white,-33.48,4.18,cz-4,2.97,.16,15)
}
