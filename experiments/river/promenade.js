import {tables} from './outdoor.js'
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

// A continuous roof garden. Reuse the crown meshes from the far bank,
// but keep this planting plan independent of the city's random stream.
export function arcade(put,shapes,{white,chrome,steel,wood,light}){
 shapes.fascia=new T.PlaneGeometry().rotateY(-Math.PI/2)
 let seed=791
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 function tree(x,z,h){
  const angle=rand()*6.28
  put(0x67513a,x,3.88+h*.31,z,.12,h*.68,.12,0,'twig')
  for(let i=0;i<4;i++){
   const a=angle+i*2.4,len=h*(.18+.04*rand())
   const dx=len*Math.cos(a),dz=len*Math.sin(a),y=3.88+h*(.29+i*.083)
   put(0x67513a,x+dx*.5,y+len*.5,z+dz*.5,.062,len*1.414,.062,-.785,'twig',-a)
   const size=h*(.45+.23*rand())
   put(i%2?0x92a854:0xb5b257,x+dx,y+len-.4*size,z+dz,size*1.54,size,size*1.4,0,i%2?'canopy0':'canopy2',a)
  }
 }
 for(let z=21;z>=-84;z-=7){
  put(steel,9.46,3.56,z,3.62,.16,7)
  put(steel,11.16,4.19,z,.05,1.1,7)
  put(chrome,7.65,3.622,z,.042,.032,7)
  put(white,8,3.73,z,.44,.18,7)
  put(0x628294,7.84,4.48,z,1,1.4,7,0,'fascia')
  put(chrome,7.84,5.188,z,.07,.032,7)
  for(let j=0;j<4;j++){
   const joint=z-3.5+j*1.75
   put(steel,7.868,4.46,joint,.044,1.44,.027)
   for(const y of [3.98,5.04])put(chrome,7.832,y,joint,.037,.067,.072)
  }
  // Stagger the beds to open views toward the river.
  const side=rand()<.5?1:-1
  const bed=z+side*1.42
  put(steel,8.54,3.84,bed,1.03,.42,3.59)
  put(wood,8.54,4.04,bed,1.06,.082,3.63)
  for(let j=0;j<6;j++){
   const x=8.36+rand()*.41
   put(rand()<.55?0xabba53:0x608043,x,4.078,bed-1.42+j*.56,1.47,.51+rand()*.83,1.28,0,'canopyBed',rand()*6)
  }
  tree(8.66,bed+rand()-.5,2.36+rand()*1.01)
  const far=z-side*(1.2+rand())
  put(steel,10.43,3.83,far,1.03,.42,2.44)
  put(0x608043,10.43,4.04,far,1.34,.96,2.84,0,'canopyBed')
  tree(10.43,far,3.42+rand()*1.58)
  const seat=z-side*1.8
  for(const d of [-.77,.77])put(steel,8.53,3.85,seat+d,.44,.42,.09)
  for(let j=0;j<4;j++)put(wood,8.32+j*.139,4.085,seat,.13,.075,2.04)
  for(const d of [-.77,.77])put(steel,8.782,4.34,seat+d,.044,.61,.047)
  for(const y of [4.39,4.57])put(wood,8.782,y,seat,.07,.153,2.04)
  put(steel,8.29,4.31,z+3.39,.1,1.34,.1)
  put(light,8.29,5.074,z+3.39,.085,.19,.085)
  put(steel,8.29,5.184,z+3.39,.116,.041,.116)
 }
}
