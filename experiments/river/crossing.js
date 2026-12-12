import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {porcelain} from './porcelain.js'

// Loft continuous profiles along the actual line between the apartment cores.
// Coordinates across the deck and above it are in metres.
export function crossing(put,shapes){
 const parts=new Map()
 const cross=new T.Vector3(22,0,110).normalize()
 function sweep(key,section){
  const points=[],indices=[],steps=144
  for(let i=0;i<=steps;i++){
   const t=i/steps
   const arch=4*t*(1-t)
   const profile=section(arch)
   for(const [j,[x,y]] of profile.entries()){
    const k=points.length/3,n=profile.length
    points.push(-87+110*t+cross.x*x,32.4-5.9*arch+y,-8-22*t+cross.z*x)
    if(i&&j)indices.push(k-n-1,k-n,k,k-n-1,k,k-1)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  if(!parts.has(key))parts.set(key,[])
  parts.get(key).push(geo)
 }
 sweep('keel',a=>[[-1.42,0],[1.42,0],[1.42,-.34],[.77,-.51],[0,-.57],[-.77,-.51],[-1.42,-.34]])
 for(const side of [-1,1]){
  const strip=(name,section)=>sweep(name,a=>section(a).map(([x,y])=>[x*side,y]))
  strip('railShell',a=>[[.46,-.49],[.72,-.58],[1.08,-.55],[1.41,-.45],
   [1.6,-.29],[1.65,-.13],[1.63,.018],[1.57,.11],[1.4,.16],[1.26,.09],[1.24,0]])
  strip('lineLight',a=>[[.65,-.573],[.74,-.595],[.8,-.59]])
  // The tension ribbons gather at midspan and flare into the tower balconies.
  const height=a=>1.67+6.1*(1-a)
  strip('railGlass',a=>[[1.42,.08],[1.54,.53],[1.56,.96],[1.54,1.3]])
  strip('keel',a=>[[1.49,1.23],[1.59,1.23],[1.6,1.31],[1.49,1.33]])
  strip('railShell',a=>{
   const h=height(a),r=.14+.23*(1-a)
   return [[1.32,h],[1.48,h-r*.47],[1.65,h-r*.28],[1.73,h+r*.32],
    [1.65,h+r],[1.48,h+r*1.16],[1.34,h+r*.68],[1.32,h]]
  })
  for(let j=4;j<25;j++){
   const t=j/28,h=height(4*t*(1-t))-1.29
   if(h>.08)put(0x95acb5,-87+110*t+side*1.53*cross.x,32.4-23.6*t*(1-t)+1.29+h/2,
    -8-22*t+side*1.53*cross.z,.063,h,.063,0,'round')
  }
 }
 for(const [key,list] of parts){
  shapes[key]=mergeGeometries(list)
  put(0xffffff,0,0,0,1,1,1,0,key)
 }
 const railShell=porcelain(0xf4f7f6)
 railShell.side=T.DoubleSide
 const keel=porcelain(0x435661)
 keel.side=T.DoubleSide
 return {railShell,keel,
  railGlass:new T.MeshStandardMaterial({color:0x628e99,roughness:.1,metalness:.46,
   side:T.DoubleSide,transparent:true,opacity:.58,depthWrite:false}),
  lineLight:new T.MeshBasicMaterial({color:0xf1ffff,side:T.DoubleSide,toneMapped:false})}
}
