import * as T from 'three'
import {shuttlePeriod} from './shuttle.js'
import {deliveryLane} from './couriers.js'

export const signs=[-13,-42,-68]
const ivory='#fff6de',mint='#a0f0d3',gold='#ffb05b'
const routeX=z=>32+320*(deliveryLane.south-z)/(deliveryLane.south-deliveryLane.north)

function panel(index,z){
 const paper=document.createElement('canvas')
 paper.width=384
 paper.height=1152
 const c=paper.getContext('2d',{alpha:false})
 const text=(s,x,y,px,color=ivory,weight=500,align='left')=>{
  c.fillStyle=color
  c.textAlign=align
  c.font=weight+' '+px+'px "Hiragino Sans",system-ui,sans-serif'
  c.fillText(s,x,y)
 }
 function dot(x,y,r,color){
  c.fillStyle=color
  c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fill()
 }
 function line(x1,y1,x2,y2,width,color){
  c.strokeStyle=color; c.lineWidth=width
  c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.stroke()
 }
 const bg=c.createLinearGradient(0,0,0,1152)
 bg.addColorStop(0,'#18525b')
 bg.addColorStop(.42,'#103742')
 bg.addColorStop(1,'#081f2b')
 c.fillStyle=bg
 c.fillRect(0,0,384,1152)
 text('水庭区',29,128,66,ivory,600)
 text('R I V E R   G A R D E N S',33,166,19,mint)
 text('RG   /   0'+(index+1),33,48,23)
 const places=[['水辺の庭','Riverside garden'],['カフェ','Café'],['環状塔','Ring Tower']]
 for(const [i,[title,en]] of places.entries()){
  const y=396+i*111
  line(31,y-50,353,y-50,1.6,'#4b747b')
  text(title,31,y,34)
  text(en,32,y+34,22,'#b0d4ce')
  c.lineWidth=3.3;c.strokeStyle=mint
  if(i===0){
   for(const k of [-10,1,12]){
    c.beginPath();c.moveTo(302,y+k);c.bezierCurveTo(322,y+k-16,331,y+k+15,351,y+k);c.stroke()
   }
  }else if(i===1){
   c.beginPath();c.arc(323,y,17,0,Math.PI);c.stroke()
   c.beginPath();c.arc(341,y+5,6,-Math.PI/2,Math.PI/2);c.stroke()
   line(305,y,341,y,3.3,mint);line(303,y+23,344,y+23,3.3,mint)
   for(let x=318;x<=328;x+=10)line(x,y-8,x+2,y-18,3.3,mint)
  }else{
   c.beginPath();c.ellipse(326,y+2,17,23,.4,0,2*Math.PI);c.stroke()
   line(302,y+11,350,y+11,3.3,mint)
  }
 }
 line(31,679,353,679,2,mint)
 text('リニア線',31,740,33)
 text('MAGLEV',32,775,20,mint)
 text('次の通過',32,852,23)
 line(31,932,353,932,1.6,'#4b747b')
 text('配送ロボット',31,983,28)
 text('▼ 現在地',32,1122,20,mint)
 text('ロボット',352,1122,20,gold,500,'right')
 dot(257,1114,6,gold)
 // Cache typography and icons. Both faces of a kiosk share one live texture.
 const screen=document.createElement('canvas')
 screen.width=paper.width; screen.height=paper.height
 const face=screen.getContext('2d',{alpha:false})
 const map=new T.CanvasTexture(screen)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 const material=new T.MeshBasicMaterial({map,toneMapped:false,fog:false})
 const water=['#428b89','#5bafa0','#90d6b3','#278080','#13565e','#103742']
 const here=routeX(z)
 let last=-Infinity,lastPass
 function update(t,eye,roverZ,nextPass,reduced){
  const near=Math.abs(eye.z-z)<14
  const period=near&&!reduced ? 1/16 : 1
  const seconds=nextPass(z)
  if(t>=last && t-last<period-1e-5 && seconds===lastPass)return
  lastPass=seconds
  last=t
  const phase=reduced?0:t+index*1.4
  face.drawImage(paper,0,0)
  // Kinetic river print. The tide runs behind the fixed lettering.
  face.fillStyle=gold
  face.beginPath();face.arc(292,227,53,0,Math.PI*2);face.fill()
  for(const [i,color] of water.entries()){
   face.fillStyle=color
   face.beginPath()
   for(let x=0;x<=384;x+=4){
    const y=215+i*19+14*Math.sin(.017*x+phase*.9+i*.63)+9*Math.cos(x*.029-phase*.45+i)
    face.lineTo(x,y)
   }
   face.lineTo(384,345);face.lineTo(0,345);face.fill()
  }
  face.fillStyle=gold
  face.textAlign='right'
  face.font=seconds?'600 76px ui-monospace,monospace':'600 47px sans-serif'
  face.fillText(seconds?seconds+'s':'通過中',352,855)
  face.fillStyle='#37606a';face.fillRect(32,890,320,5)
  face.fillStyle=gold;face.fillRect(32,890,320*(1-seconds/Math.ceil(shuttlePeriod)),5)
  face.fillStyle='#54787c';face.fillRect(32,1045,320,4)
  for(const stop of signs){
   face.fillStyle='#89aab1'
   face.fillRect(routeX(stop)-2,1035,4,24)
  }
  face.fillStyle=mint
  face.beginPath();face.moveTo(here,1033);face.lineTo(here-10,1018);face.lineTo(here+10,1018);face.fill()
  const x=routeX(roverZ)
  for(const radius of [18+6*Math.sin(phase*3),9]){
   face.fillStyle=radius===9?gold:'#ffb05b47'
   face.beginPath();face.arc(x,1047,radius,0,2*Math.PI);face.fill()
  }
  map.needsUpdate=true
 }
 return {material,update}
}

export function directories(shapes,put,materials){
 const plane=new T.PlaneGeometry(.644,1.93)
 const screens=signs.map((z,i)=>{
  const name='directory'+i
  const screen=panel(i,z)
  shapes[name]=plane
  materials[name]=screen.material
  put(0x363f41,4.87,1.14,z,.7,2.28,.18,0,'box',-.31)
  put(0x413f37,4.87,.086,z,.82,.172,.41,0,'box',-.31)
  put(0xffffff,4.841,1.273,z+.09,1,1,1,0,name,-.31)
  put(0xffffff,4.899,1.273,z-.09,1,1,1,0,name,Math.PI-.31)
  return screen
 })
 return (seconds,eye,roverZ,nextPass,reduced)=>{
  for(const screen of screens)screen.update(seconds,eye,roverZ,nextPass,reduced)
 }
}
