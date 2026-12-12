import {signs} from './directory.js'
import {spring,clearOfSpring} from './spring.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const lights=[10,-.5,-12,-23.5,-35,-46.5,-58,-69.5,-81]
const lampX=-1.94

export function clearOfFixtures(x,z){
 if(Math.abs(x-5.29)<.73 && tables.some(t=>Math.abs(z-t)<1.19))return false
 if(Math.abs(x-4.87)<.69 && signs.some(t=>Math.abs(z-t)<.53))return false
 if(Math.abs(x-lampX)<.43 && lights.some(t=>Math.hypot(x-lampX,t-z)<.43))return false
 return clearOfSpring(x,z)
}

function standard(color,metalness,roughness){
 return new T.MeshStandardMaterial({color,metalness,roughness})
}

// A swept mast is tangent to the curved return at the head of each lamp.
function fixtures(shapes,put,time){
 const stem=new T.CubicBezierCurve3(
  new T.Vector3(0,2.95,0),new T.Vector3(0,3.93,0),
  new T.Vector3(.16,4.52,0),new T.Vector3(.86,4.52,0))
 const collar=(r1,r2,h,y)=>new T.CylinderGeometry(r1,r2,h,24).translate(0,y,0)
 const tube=(r,R,h)=>new T.TorusGeometry(R,r,10,64).rotateX(Math.PI/2).translate(1.39,h,0)
 shapes.mast=mergeGeometries([collar(.038,.072,2.95,1.475),
  new T.TubeGeometry(stem,30,.038,12,false),tube(.041,.535,4.52),
  new T.CylinderGeometry(.014,.014,.52,8).rotateZ(Math.PI/2).translate(-.27,3.34,0)])
 shapes.foot=mergeGeometries([collar(.139,.157,.056,.031),collar(.082,.11,.29,.19),
  collar(.075,.079,.156,1.04),collar(.047,.047,.05,3.34)])
 shapes.halo=tube(.024,.535,4.486)
 shapes.halation=tube(.067,.535,4.486)
 shapes.pennant=new T.PlaneGeometry(.403,1.52,9,22).translate(-.30,2.57,0)
 const flag=standard(0xee641e,.03,.72)
 flag.side=T.DoubleSide
 flag.emissive.setHex(0xa53504)
 flag.onBeforeCompile=s=>{
  s.fragmentShader='varying vec2 cloth;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   vec2 emblem=(cloth-vec2(.5,.83))*vec2(1.,3.77);
   float logo=1.-smoothstep(.018,.029,abs(length(emblem)-.242));
   float seam=smoothstep(.458,.476,abs(cloth.x-.5));
   float fold=.79+.16*cos(cloth.x*14.+cloth.y*2.7);
   diffuseColor.rgb=mix(diffuseColor.rgb*fold,vec3(.98,.82,.59),logo+seam*.19);
   totalEmissiveRadiance+=vec3(.89,.72,.51)*logo;
  `)
  s.uniforms.time=time
  s.vertexShader='varying vec2 cloth; uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    cloth=uv;
    float t=1.-uv.y;
    float phase=1.9*time+instanceMatrix[3].z*.35-t*4.;
    transformed.z+=t*(.086*sin(phase)+.043*sin(phase*2.3+uv.x*3.)-.11);
    transformed.x-=.028*t*(1.+sin(phase*1.5));
  `)
 }
 for(const z of lights){
  for(const name of ['mast','foot','halo','halation','pennant'])put(0xffffff,lampX,0,z,1,1,1,0,name)
 }
 return {
  mast:standard(0xece7db,.36,.27),foot:standard(0x726a62,.83,.23),pennant:flag,
  halo:new T.MeshBasicMaterial({color:new T.Color(7,6,4.7)}),
  halation:new T.MeshBasicMaterial({color:0xffefc9,transparent:true,opacity:.19,depthWrite:false,blending:T.AdditiveBlending})
 }
}

export function promenade(shapes,put,time,loader,stone){
 const finishes=fixtures(shapes,put,time)
 Object.assign(finishes,spring(put,shapes,time,loader,stone))
 return finishes
}

// Capture the actual arcade and trees once. The view vector still changes
// every frame. Do not recursively render the water and floor reflectors.
export function polish(renderer,scene,metal,hidden){
 const probe=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType})
 const eye=new T.CubeCamera(.1,300,probe)
 eye.position.set(-.71,1.45,-32.12)
 const visible=hidden.map(o=>o.visible)
 try{
  for(const obj of hidden)obj.visible=false
  eye.update(renderer,scene)
  const filter=new T.PMREMGenerator(renderer)
  const map=filter.fromCubemap(probe.texture)
  for(const material of metal){
   material.envMap=map.texture
   material.envMapIntensity=1.13
   material.needsUpdate=true
  }
  filter.dispose()
 }finally{
  probe.dispose()
  hidden.forEach((o,i)=>o.visible=visible[i])
 }
}

export const tables=[13.4,4.2,-5.8,-9.3,-21.5,-24.6,-31,-46.7,-50.4,-55,-58,-72]

export function arcade(put,shapes,chairs,{white,steel,wood,chrome}){
 // Rib pairs spring from the same pier and meet the next pair at mid-span.
 const braces=[]
 for(const side of [-1,1]){
  const path=new T.CubicBezierCurve3(
   new T.Vector3(6.91,1.16,0),new T.Vector3(6.72,4.9,.21*side),
   new T.Vector3(5.21,6,2.27*side),new T.Vector3(2.45,6.04,3.5*side))
  const arc=new T.TubeGeometry(path,28,1,12,false)
  const pos=arc.attributes.position
  const p=new T.Vector3()
  for(let i=0;i<=28;i++){
   const t=i/28,axis=path.getPointAt(t)
   const width=.083+.155*(1-t)**2
   for(let j=0;j<=12;j++){
    const k=i*13+j
    p.fromBufferAttribute(pos,k).sub(axis).multiplyScalar(width).add(axis)
    pos.setXYZ(k,p.x,p.y,p.z)
   }
  }
  braces.push(arc)
 }
 shapes.vault=mergeGeometries(braces)
 shapes.fascia=shapes.box
 for(let z=21;z>=-84;z-=7){
  put(white,0,0,z,1,1,1,0,'vault')
  put(chrome,7.83,4.86,z,.08,2.44,.108)
  for(let i=0;i<3;i++)put(white,7.91,3.94+i*.84,z,.16,.047,7)
  put(0x628294,7.96,4.88,z,.06,2.48,6.95,0,'fascia')
 }
 for(const z of tables){
  const x=5.29
  put(steel,x,.033,z,.45,.066,.45,0,'round')
  put(chrome,x,.38,z,.074,.74,.074,0,'round')
  put(wood,x,.738,z,.91,.038,.91,0,'round')
  put(0xd5c7b3,x,.766,z,.92,.024,.92,0,'round')
  for(const side of [-1,1]){
   chairs.push([x+.05*Math.sin(z+side),z+side*.68,-side*1.57+.26*Math.sin(z*3+side)])
  }
 }
}
