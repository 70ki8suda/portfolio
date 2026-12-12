import {groveBuilder} from './crowns.js'
// The far bank wraps around the ends of the promenade. Distances and heights in metres.
export function buildBank(put,shapes,rand,{white,steel,glass,wood,chrome}){
 const grove=groveBuilder(put,shapes)
 // A single local coordinate system for each house: X points to the water.
 function lodge(x,z,rotation,base,levels,width){
  const c=Math.cos(rotation),s=Math.sin(rotation)
  const part=(color,u,h,v,d,t,w,type='box')=>
   put(color,x+u*c+v*s,h+base,z-u*s+v*c,d,t,w,0,type,rotation)
  part(0x887966,0,-(base+1)*.5,0,8,base+1,width)
  const bays=Math.round(width/2.65)
  for(let j=0;j<levels;j++){
   const y=j*3.05, u=-j*.68
   part(white,u+.44,y,0,10.94,.26,width+1.26)
   part(wood,u+.37,y+2.84,0,10.4,.12,width+.62)
   part(glass,u,y+1.5,0,7.96,2.93,width)
   for(let k=0;k<5;k++){
    part(chrome,u+3-k*1.51,y+1.45,width*.5,.09,2.82,.13)
   }
   part(steel,u+5.65,y+1,0,.075,.093,width+.44)
   part(white,u+5.57,y+.34,0,.29,.39,width+.61)
   for(let k=0;k<=bays;k++){
    const v=(k/bays-.5)*width
    part(chrome,u+4.05,y+1.47,v,.17,2.9,.107)
    part(steel,u+5.64,y+.71,v,.066,.64,.066)
    if(k===bays)break
    const choice=rand()
    if(choice<.36){
     for(let m=0;m<5;m++)part(wood,u+4.28,y+1.45,v+.29*m+.22,.23,2.79,.12)
    }else if(choice<.54)part(0xd6b989,u+4.03,y+1.55,v+.87,.12,2.34,1.52)
    if(rand()<.7)part(0xffffff,u+5.93,y+.19,v+1,2.88,1.64+rand(),1,'spray1')
   }
  }
  const roof=levels*3.05
  part(white,-.68*(levels-1)+.46,roof,0,10.76,.28,width+1.7)
  part(0x526343,-.68*levels,roof+.26,0,8.2,.37,width)
  for(let n=0;n<3;n++)part(0xffffff,-.6,roof+.81,(n-1)*width*.27,4.3,2.4,1,'spray1')
 }
 function shore(z){return -80+4*Math.cos(z*.082)+2*Math.sin(z*.14)}
 for(let z=-133;z<85;z+=4){
  const x=shore(z)
  put(0x726952,x-24,.02,z,49,2,4.2)
  put(0x56623b,x-24,1,z,49,.16,4.2)
  for(let j=0;j<4;j++){
   const f=rand()
   put(0x736e54,x+f*1.75,.24-f,z+j-2,2+rand(),1.91,3,rand(),'rock',rand())
   put(0xffffff,x+.27,.79,z+j-2,3.2,1.46+rand(),1,.27,'spray1',rand())
  }
  if(rand()<.73)grove(x-1,1,z+rand()*3-1.5,3+6*rand())
  if(Math.sin(z*.27)>.14)grove(x-.5,1,z+2.4,1.58+rand()*2.51)
  for(let j=0;j<3;j++){
   const h=3+j*2+rand()*3
   put(0x455133,x-22-j*8,h*.5,z,14,h,6.4)
   grove(x-18-9*j,h,z+rand()*3,6+rand()*10)
  }
 }
 for(const [z,count,width,yaw] of [[-120,4,16,.34],[-101,2,11,.41],[-68,2,12,-.25],
    [-39,4,18,.29],[-17,3,13,-.13],[6,2,16,.32],[32,4,16,.3],[57,3,14,.1]]){
  lodge(shore(z)-9,z,yaw,1.15,count,width)
 }
 // Highlands disappear behind the saddle seen through the ring.
 for(const z of [-95,-54,-23,18,45])lodge(shore(z)-27,z,.48,7,3,14)
 for(const dir of [-1,1]){
  const z=dir<0?-136:75
  for(let x=-76;x<=16;x+=5){
   put(0x555d46,x,0,z,5.2,3,13)
   const bend=2*Math.cos(x*.31)
   grove(x,1,z-dir*4+bend,3+rand()*7)
   grove(x+2,1,z+dir*3,9+rand()*10)
   grove(x+rand()*4,1,z-dir*5,1.5+rand()*3.8)
  }
 }
}
