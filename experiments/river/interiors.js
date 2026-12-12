import * as T from 'three'

// Two planes for each of eight suites. Top half of the sheet is the far wall,
// bottom half the free-standing fittings. No extra scene nodes or downloads.
export function roomAtlas(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 const ctx=canvas.getContext('2d')
 let seed=3917
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 function box(x,y,w,h,color){
  ctx.fillStyle=color
  ctx.fillRect(x,y,w,h)
 }
 const charcoal='#202529',wood='#976649',ivory='#dbd6c4'
 function plant(x,y,h){
  ctx.fillStyle='#303e32'
  for(let i=0;i<14;i++){
   const a=random()*2-1
   ctx.beginPath()
   ctx.ellipse(x+a*h*.16,y-h*(.26+random()*.55),.07*h,.2*h,a,0,Math.PI*2)
   ctx.fill()
  }
  box(x-h*.13,y-h*.23,h*.26,h*.23,'#5b4d40')
 }
 function lamp(x,y,width){
  box(x-1,0,2,y,charcoal)
  ctx.shadowColor='#ffb85d'
  ctx.shadowBlur=14
  box(x-width/2,y,width,5,'#ffefd5')
  ctx.shadowBlur=0
 }
 function display(x,y,w,h){
  box(x,y,w,h,'#4f3b31')
  for(let row=0;row<3;row++){
   const v=y+h*(row+1)/3
   for(let i=3;i<w-9;i+=11)box(x+i,v-11-random()*13,7,18,[ivory,'#91a9aa',wood][Math.floor(random()*3)])
   box(x,v-6,w,5,'#cda171')
   box(x,v-2,w,3,'#fbe3b2')
  }
 }
 function table(x,y,width){
  for(const side of [-1,1])box(x+side*(width/2-8),y,5,64,charcoal)
  box(x-width/2,y,width,8,wood)
  box(x-width/2,y,width,2,ivory)
 }
 for(let i=0;i<8;i++){
  const retail=i<2,meeting=i===4||i===7
  ctx.save()
  ctx.translate(i%4*256,Math.floor(i/4)*256)
  const wall=ctx.createLinearGradient(0,0,0,256)
  wall.addColorStop(0,'#33363a')
  wall.addColorStop(.32,retail?'#ffca88':i%2?'#cca77d':'#a5b9bc')
  wall.addColorStop(1,'#353838')
  box(0,0,256,256,wall)
  if(retail){
   display(8,80,98,108)
   if(i===0)display(160,83,87,105)
   else{
    box(166,73,79,60,'#473a32')
    for(let j=0;j<4;j++)box(175,86+j*9,36+j*6,2,ivory)
    plant(204,193,49)
   }
   box(113,65,40,160,charcoal)
  }else{
   const shift=i%2?13:117
   box(shift,40,129,144,'#c1dce3')
   for(let k=0;k<4;k++)box(shift+k*42,40,4,146,'#465865')
   box(shift,38,129,15+random()*42,'#768686')
   const x=shift===13?148:8
   if(meeting)box(x,70,94,62,'#273137')
   else if(i===2||i===5){
    // Low storage cabinet under a whiteboard, out of the daylight strip.
    box(x,66,92,56,'#717d7b')
    box(x+2,68,88,51,'#c5caca')
    box(x,151,95,56,'#536063')
    for(let j=0;j<3;j++)box(x+1+31*j,153,29,52,'#899493')
    plant(x+25,151,48)
   }else{
    box(x+13,43,65,84,'#44453f')
    box(x+16,46,59,78,ivory)
    box(x+20,69,51,38,i===3?'#95705a':'#638485')
   }
  }
  box(0,216,256,40,'#2a3131')
  box(0,20,256,7,'#343635')
  plant(i%2?49:183,211,100)
  ctx.translate(0,512)
  ctx.beginPath()
  ctx.rect(0,0,256,256)
  ctx.clip()
  if(retail){
   for(const x of [36,99,171,224])lamp(x,47+Math.floor(random()*32),22)
   table(128,151,240)
   box(11,158,234,85,i?'#79503b':'#5b5848')
   for(let k=0;k<16;k++)box(14+k*14,159,3,82,'#403931')
   for(const x of [36,63,88,182,211])box(x,133,19,18,ivory)
   box(111,117,42,34,charcoal)
  }else{
   lamp(123,32+i%3*10,117)
   const y=meeting?180:173
   table(128,y,214)
   for(const x of (meeting?[56,105,154,203]:[56,173])){
    if(!meeting){
     box(x-2,y-36,5,36,charcoal)
     box(x-23,y-59,48,38,'#222c32')
     box(x-20,y-56,42,31,i%2?'#7c9ba4':'#30414a')
    }
    box(x+7,y-10,32,49,'#222b2a')
    box(x+19,y+30,6,37,charcoal)
   }
  }
  if(i%3!==0)plant(i%2?220:21,235,75+random()*61)
  ctx.restore()
 }
 const atlas=new T.CanvasTexture(canvas)
 atlas.colorSpace=T.SRGBColorSpace
 return atlas
}
