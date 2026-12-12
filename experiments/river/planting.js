import {boughs} from './boughs.js'

// The same curved shoreline describes the soil, the planting and pedestrian clearance.
export const beds = [[6,20],[-19,2],[-41,-24],[-68,-49],[-86,-73]]
export const seats = [9,-17,-37,-62]
export function edge(z) {
 for (const [start,end] of beds) {
  if(z<start || z>end) continue
  const tip = Math.min(1,(z-start)/2,(end-z)/2)
  return -4.6 + Math.sqrt(tip*(2-tip))*(1.82+.46*Math.sin(z*.8)+.29*Math.cos(z*.41))
 }
 return -4.6
}

export function plant(put,rand,shapes) {
 const wood=boughs()
 const flowers=[]
 const tau=Math.PI*2
 let overhang
 // Build from the parent endpoint to keep every fork attached when bending the trunk.
 function branch([x,y,z],angle,length,rise,width) {
  const dx=length*Math.cos(angle),dz=length*Math.sin(angle)
  const tip=[x+dx,y+rise,z+dz]
  if(width)wood.limb([[x,y,z],tip],width)
  return tip
 }
 function tree(z,size,lean,overPath) {
  let tip=[-3.87,-.025,z]
  const trunk=[tip]
  const reach=rand()*tau
  for(let i=0;i<4;i++){
   tip=branch(tip,lean+.54*rand(),size*(.06+.18*rand()),.64*size)
   trunk.push(tip)
   if(i===2 && overPath)overhang=tip
   if(i<1)continue
   for(let j=0;j<3;j++){
    const a=reach+j*tau/3+i*1.5+.32*Math.sin(j*8+z+i)
    const span=(.56+rand()*.86)*size, rise=(1.26+rand()*.85)*size
    const bend=branch(tip,a-.23,span*.41,rise*.55)
    const fork=branch(bend,a+.17,span*.59,rise*.45)
    wood.limb([tip,bend,fork],.149*size)
    for(let k=-1;k<=1;k++){
     const dir=a+k*.86
     const end=branch(fork,dir,(.44+rand())*size,(.38+rand()*.86)*size,.074*size)
     for(let s=-1;s<=1;s++){
      const angle=dir+s*1.1
      const [x,y,t]=branch(end,angle,(.22+rand()*.53)*size,rand()*.59*size,.032*size)
      for(let l=0;l<4;l++){
       const w=size*(.54+rand()*.64)
       const width=w*(.57+.32*rand()),height=w*(.91+.36*rand())
       const azimuth=angle+l*1.56+.33*rand()
       // Shelter darker, broader sprays below the current year's growth.
       const mature=l<2 || (l===2&&i<3)
       const variety=(mature?2:0)+((j+k+l+1)%2)
       put(0xffffff,x,y,t,width*(mature?1.3:1),height,1,rand()*1.38+(mature?.55:.27),
          'sprig'+variety,azimuth)
      }
     }
    }
   }
  }
  wood.limb(trunk,.36*size,true)
 }
 for(const [lo,hi] of beds){
  for(let z=lo+.05;z<hi;z+=.1){
   const w=edge(z)+4.6
   if(w<.42)continue
   if(rand()<.3){
    const r=.11+.42*rand()**2
    put(rand()<.5?0x887e6b:0x636151,edge(z)-r*.25,.035,z,r,r*.64,r*1.49,rand(),'rock',rand())
   }
   for(let n=0;n<2;n++){
    const f=rand(), x=-4.55+(w-.17)*f
    const field=Math.sin(z*1.28+x*.97)+.55*Math.cos(z*2.33)
    const h=(.23+(.38+.63*rand())*(1-f*.72))*(1+.22*field)
    if(field>-.58 || rand()<.24){
     if(f>.48 && h>.42)flowers.push({x,y:h*.86,z})
     const card=field>.56?'spray2':'spray3'
     for(let j=0;j<2;j++)put(0xffffff,x,h*.33,z,h,h*.8,1,rand()*.48-.24,card,rand()+j*1.57)
    }
    // Clumps of narrow tapered blades growing out over the lip of the stone.
    for(let j=0;j<7;j++){
     const a=rand()*tau, tilt=.12+rand()*.99, len=h*(.36+.57*rand())
     const r=len*Math.sin(tilt)*.5+.034
     put(j%2?0x66712f:0x86933e,x+r*Math.cos(a),.034+len*Math.cos(tilt)*.5,z+r*Math.sin(a),
         .024+rand()*.035,len,.017,-tilt,'blade',-a)
    }
   }
  }
 }
 const trees=[[12,1.32,2],[-5.6,1.26,.4,true],[-16,.92,4],[-28,1.3,1],[-33,.83,2],[-56,1.2,0],[-64,1.38,5],[-79,.88,3]]
 for(const args of trees)tree(...args)
 // One riverward tree reaches out over the path. Keep its crown above head height.
 let seed=317
 const scatter=()=> (seed=seed*16807%2147483647)/2147483647
 const bough=branch(overhang,-1.32,1.52,.96)
 const end=branch(bough,-1.89,.91,1.58)
 wood.limb([overhang,bough,end],.128)
 for(let i=0;i<7;i++){
  const a=-2.64+i*.33
  const point=branch(end,a,.52+scatter()*.98,scatter()*.56-.29,.031)
  for(let j=0;j<5;j++){
   const [x,y,z]=branch(point,a+(j-2)*.44,.15+.31*scatter(),scatter()*.35-.12,.012)
   put(0xffffff,x,y,z,.62,.91,1,scatter()*1.63+.19,j%2?'sprig0':'sprig1',a+j*1.3)
  }
 }
 shapes.zelkova=wood.geometry()
 put(0xffffff,0,0,0,1,1,1,0,'zelkova')
 return {flowers,trees}
}
