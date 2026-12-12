import {spillway} from './spillway.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Tucked into the riverside bed. Reserve the projecting seat, not the whole walk.
const cx=-1.52,cz=-32.12,radius=1.37
export function clearOfSpring(x,z){
 const dx=x-cx,dz=z-cz
 return Math.hypot(dx,dz)>radius+.29+(dx>0&&Math.abs(dz)<1.43?.43:0)
}

export function spring(put,shapes,time,loader,stone){
 const parts=new Map()
 function add(name,geometry){
  if(!parts.has(name))parts.set(name,[])
  parts.get(name).push(geometry.index?geometry.toNonIndexed():geometry)
 }
 const tau=2*Math.PI
 const ring=(name,profile,start=0,sweep=tau,segments=96)=>
  add(name,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments,start,sweep))
 // A honed lip above a deeply recessed drain. All profiles are in metres.
 ring('limestone',[[1.19,.24],[1.32,.24],[1.34,.26],[1.37,.41],[1.364,.43],
  [1.344,.44],[1.24,.44],[1.226,.43],[1.226,.16]])
 ring('drain',[[1.18,0],[1.23,.02],[1.23,.31]])
 ring('brass',[[1.234,.404],[1.235,.436],[1.227,.437],[1.223,.402]])
 ring('guideLight',[[1.25,.214],[1.25,.229]])
 const box=(w,h,d)=>new T.BoxGeometry(w,h,d)
 for(let j=0;j<50;j++){
  const angle=.74+1.66*(j+.5)/50
  const top=new RoundedBoxGeometry(.046,.046,.408,2,.005)
  const v=top.attributes.position
  for(let k=0;k<v.count;k++)v.setX(k,v.getX(k)*(1+v.getZ(k)/1.57))
  add('slats',top.translate(0,.448,1.575).rotateY(angle))
  if(j%9===2){
   // A cantilever reaches both rails, with the inner end let into the stone.
   add('brass',box(.052,.052,.438).translate(0,.354,1.493).rotateY(angle))
   add('brass',box(.046,.048,.43).rotateX(-.53).translate(0,.236,1.426).rotateY(angle))
   add('drain',box(.058,.198,.087).translate(0,.205,1.24).rotateY(angle))
  }
 }
 for(const r of [1.4,1.681])ring('drain',[[r,.38],[r+.042,.38],[r+.042,.425],[r,.425],[r,.38]],.74,1.66,48)
 const water=spillway(add,loader,time)
 let seed=3642
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 // River pebbles, reeds and a few rafts of water lilies at the quiet edge.
 for(let i=0;i<47;i++){
  const a=3.55+rand()*2.5,r=.85+rand()*.26,x=Math.sin(a)*r,z=Math.cos(a)*r
  const s=.083+.16*rand()
  put(i%2?0x887e6b:0x636151,cx+x,.363,cz+z,s*1.88,s*1.26,s*1.33,rand()*.2,'rock',a)
  if(i%3===0 || Math.abs(z)<.34)continue
  for(let j=0;j<9;j++){
   const h=.28+rand()*.79,lean=rand()*.55
   const leaf=new T.PlaneGeometry(.024,h,1,6).translate(0,h/2,0)
   const v=leaf.attributes.position
   for(let k=0;k<v.count;k++){
    const t=v.getY(k)/h
    v.setXYZ(k,v.getX(k)*(1-t*t),h*t-lean*t*t*.23,lean*t*t*.5)
   }
   leaf.computeVertexNormals()
   add(j%3?'iris':'rush',leaf.rotateY(rand()*tau).translate(x,.39,z))
  }
  if(i%4===0)put(0xffffff,cx+x,.4,cz+z,.88,.62+.25*rand(),.85,.18,'bloom0',a)
 }
 for(const [x,z] of [[.44,.65],[.62,.48],[-.17,-.84],[.08,-.76],[-.34,.81]]){
  for(let i=0;i<6;i++){
   const a=i*2.4,r=i?.13+rand()*.13:0
   const size=.069+.061*rand()
   const pad=new T.RingGeometry(.002,size,40,5,.24,tau-.42)
   const p=pad.attributes.position,colors=[]
   const green=new T.Color(i%3?0x69853b:0x51763c)
   for(let j=0;j<p.count;j++){
    const u=p.getX(j),v=p.getY(j),d=Math.hypot(u,v)/size,theta=Math.atan2(v,u)
    const vein=Math.cos(theta*10)
    p.setZ(j,d*d*(.004+.006*Math.sin(3*theta+a)+.002*vein))
    const tone=(.63+d*.44+.12*vein)*(.8+.32*rand())
    colors.push(green.r*tone,green.g*tone,green.b*tone)
   }
   pad.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   pad.computeVertexNormals()
   add('pad',pad.rotateX(-Math.PI/2).rotateY(a).translate(x+r*Math.sin(a),.387+i*.001,z+r*Math.cos(a)))
  }
  add('pollen',new T.SphereGeometry(.021,12,7).translate(x,.425,z))
  for(let i=0;i<14;i++){
   const petal=new T.SphereGeometry(1,7,4).scale(.019,.009,.052)
   add('petal',petal.translate(0,0,.041).rotateX(-.22-i*.064).rotateY(i*2.4).translate(x,.394,z))
  }
 }
 for(const [key,list] of parts){
  shapes[key]=mergeGeometries(list)
  put(0xffffff,cx,0,cz,1,1,1,0,key)
 }
 const standard=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})
 const slab=(color,scale)=>{
  const material=standard(color,.03,.7)
  material.onBeforeCompile=s=>{
   s.uniforms.grain={value:stone}
   s.vertexShader='varying vec3 pos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n pos=position;')
   s.fragmentShader='uniform sampler2D grain;varying vec3 pos;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 st=vec2(pos.z+.73*pos.x,pos.y+.46*pos.x)*${scale.toFixed(2)};
    float fleck=texture2D(grain,st).r;
    float broad=texture2D(grain,st*.29).g;
    float dry=smoothstep(.379,.41,pos.y+fleck*.036);
    diffuseColor.rgb*=(.64+fleck*1.8+broad)*mix(.43,1.,dry);
   `)
  }
  material.customProgramCacheKey=()=>String(scale)
  return material
 }
 const slats=standard(0x976039,0,.65)
 slats.onBeforeCompile=s=>{
  s.uniforms.grain={value:stone}
  s.fragmentShader='uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 coord=vec2(vUv.x*2.,vUv.y*.19);
    diffuseColor.rgb*=.59+2.58*texture2D(grain,coord).r;
  `)
 }
 slats.defines={USE_UV:''}
 return {...water,slats,slate:slab(0x545859,2.4),
  limestone:slab(0xd6ceb6,1.6),drain:standard(0x26312f,.54,.49),brass:standard(0xc89554,.81,.24),
  iris:standard(0x537138,.02,.62),rush:standard(0xaabc54,.03,.65),petal:standard(0xffdbd4,.03,.38),
  pollen:standard(0xffb137,.03,.54),pad:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.38}),
  guideLight:new T.MeshBasicMaterial({color:0xffce88})}
}
