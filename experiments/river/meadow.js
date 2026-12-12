import * as T from 'three'
import heads from './meadow.json'
import {edge} from './planting.js'

// A whole plant shares one pivot at ground level, including the seed disc.
// The two flower heads are reduced offline by scripts/river/flowers.py.
function bloom(head,petal){
 const xyz=[],rgb=[],tri=[]
 const add=(x,y,z,tone,shade=1)=>{
  xyz.push(x,y,z)
  rgb.push(tone.r*shade,tone.g*shade,tone.b*shade)
 }
 const stem=new T.Color(0x798834)
 for(let i=0;i<=4;i++){
  const t=i/4
  for(let k=0;k<4;k++){
   const a=k*Math.PI*.5
   add(.11*t*t+.005*Math.cos(a),t,.005*Math.sin(a),stem,.31+.69*t)
   const u=i*4+k,v=i*4+(k+1)%4
   if(i)tri.push(u-4,u,v,v,v-4,u-4)
  }
 }
 for(let i=0;i<7;i++){
  const h=.08+i*.101, a=i*2.4
  const offset=xyz.length/3
  for(const [r,s,dh] of [[0,0,0],[.11,.034,.062],[.12,0,.082],[.11,-.034,.062],[.24,0,.09]]){
   add(.11*h*h+r*Math.cos(a)-s*Math.sin(a),h+dh,r*Math.sin(a)+s*Math.cos(a),stem,.47+dh*4)
  }
  for(const v of [0,1,2,0,2,3,2,1,4,2,4,3])tri.push(offset+v)
 }
 head.forEach(({vertices,faces},part)=>{
  const offset=xyz.length/3
  const color=new T.Color(part?petal:0xf4a018)
  for(let i=0;i<vertices.length;i+=3){
   const [x,y,z]=vertices.slice(i,i+3).map(n=>n/10000)
   add(.11+x,1+z,-y,color,part ? 1.2+Math.min(1.3,Math.hypot(x,y)*19) : 1+z*22)
  }
  for(const v of faces)tri.push(offset+v)
 })
 return mesh(xyz,rgb,tri)
}

function mesh(xyz,rgb,tri){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(tri)
 g.computeVertexNormals()
 return g
}

export function meadow(put,shapes,beds,flowers){
 let state=919
 const roll=()=> (state=state*16807%2147483647)/2147483647
 shapes.bloom0=bloom(heads[0],0xfff8ec)
 shapes.bloom1=bloom(heads[1],0xff9772)
 const xyz=[],rgb=[],tri=[]
 const earth=new T.Color(0x644932),rim=new T.Color(0x736455)
 for(const [start,end] of beds){
  for(let j=0;j<=(end-start)*20;j++){
   const z=start+j*.05,x=Math.max(-4.577,edge(z)),base=xyz.length/3
   for(const [u,h,tone] of [[-4.6,.04,earth],[x-.023,.04,earth],[x-.023,.05,rim],[x,.05,rim],[x,-.01,rim]]){
    xyz.push(u,h,z)
    const c=tone.clone().multiplyScalar(.8+.35*roll())
    rgb.push(c.r,c.g,c.b)
   }
   if(j)for(let k=0;k<4;k++){
    const u=base+k
    tri.push(u-5,u,u+1,u-5,u+1,u-4)
   }
  }
  for(let z=start+.65;z<end-.45;z+=.44+roll()*.87){
   const kind=roll()<.2?1:0, tall=.55+.30*roll()
   const depth=.19+roll()*.18
   for(let j=0;j<7;j++){
    const t=z+(roll()-.5)*.64, x=edge(t)-depth+(roll()-.5)*.27
    if(x< -4.42)continue
    const h=tall*(.76+roll()*.48),w=.58+roll()*.23
    const a=roll()*6.28, lean=(roll()-.46)*.73
    put(0xffffff,x,.039,t,w,h,w,lean,'bloom'+kind,a)
    const r=w*.11*Math.cos(lean)-h*Math.sin(lean)
    flowers.push({x:x+r*Math.cos(a),y:.05+h*Math.cos(lean)+w*.11*Math.sin(lean),z:t-r*Math.sin(a)})
   }
  }
 }
 shapes.border=mesh(xyz,rgb,tri)
 put(0xffffff,0,0,0,1,1,1,0,'border')
}
