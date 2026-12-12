import * as T from 'three'
import {porcelain} from './porcelain.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

export const trackX=-31
export const trackTop=1.51
export const carCount=6
// Start with the rear cab inside the north end of the guideway.
const speed=6,start=92,periodMetres=start+181
export const shuttlePeriod=periodMetres/speed
export function shuttleZ(seconds){
 return start-((seconds*speed+start+43)%periodMetres)
}

// The first cab faces -Z. Measure the actual extremities, including the
// nose overhang, once so a board reads 'passing' until the last car clears.
export function passageClock(train){
 const bounds=new T.Box3().setFromObject(train)
 const front=bounds.min.z-train.position.z,rear=bounds.max.z-train.position.z
 return z=>{
  const distance=train.position.z+front-z
  if(distance<=0 && train.position.z+rear>=z)return 0
  return Math.ceil((distance<0 ? distance+periodMetres : distance)/speed)
 }
}

// Loft the carriage in horizontal sections. At a cab the same sections carry
// the raked wraparound glass, sill and lamp recess all the way around the nose.
// Profiles are [height, half width, cab reach, cab corner depth].
function skin(cab,z,profile){
 const points=[],indices=[],steps=36,n=2*(steps+1)
 for(const [y,w,reach,r] of profile){
  for(const end of [1,-1]){
   const nose=end===cab,depth=nose?r:Math.min(.19,w*.7)
   const extent=nose?reach:4.36
   for(let k=0;k<=steps;k++){
    const a=Math.PI*k/steps
    const c=Math.cos(a),s=Math.sin(a)
    const x=nose?w*c:Math.sign(c)*(w-depth)+depth*c
    // Lift the sill as it sweeps round the tip of the cab.
    const rise=nose ? .145*s*s*Math.exp(-((y-3.97)**2)/.107):0
    points.push(end*x,y+rise,z+end*(extent-depth+depth*s))
   }
  }
 }
 for(let row=0;row<profile.length-1;row++)for(let i=0;i<n;i++){
  const a=row*n+i,b=row*n+(i+1)%n
  indices.push(a,a+n,b,b,a+n,b+n)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}

export function shuttle(){
 const pieces=new Map()
 const shell=porcelain()
 const glass=new T.MeshStandardMaterial({color:0x183440,metalness:.46,roughness:.085,
  envMapIntensity:2.1,transparent:true,opacity:.82,depthWrite:false})
 const light=new T.MeshBasicMaterial({vertexColors:true})
 const pearl=0xe5eaec,ink=0x12252d,trim=0x617580
 function add(geometry,color,finish=shell){
  const g=geometry.index?geometry.toNonIndexed():geometry
  g.deleteAttribute('uv')
  if(finish.vertexColors){
   const rgb=new T.Color(color)
   if(finish===light)rgb.multiplyScalar(3)
   const values=new Float32Array(g.attributes.position.count*3)
   for(let i=0;i<values.length;i+=3)rgb.toArray(values,i)
   g.setAttribute('color',new T.BufferAttribute(values,3))
  }
  if(!pieces.has(finish))pieces.set(finish,[])
  pieces.get(finish).push(g)
 }
 function block(x,y,z,w,h,d,color,r=0,finish=shell){
  const g=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)
  add(g.translate(x,y,z),color,finish)
 }
 for(let i=0;i<carCount;i++){
  const cab=i===0?-1:i===carCount-1?1:0
  const z=9*i
  const band=(color,...rows)=>add(skin(cab,z,rows),color,color===null?glass:shell)
  const skirt=[3.17,1.12,6.19,2.15]
  const bottom=[3.965,1.344,6.06,3.09],top=[5.05,1.255,3.94,1.51]
  // The lower shell continues up into the sill, with a single hairline of
  // light let into the return. Nothing is mounted over the glazing.
  band(ink,[3.04,.935,5.76,1.71],skirt)
  const ledBase=[3.86,1.341,6.29,2.99],ledTop=[3.921,1.343,6.16,3.05]
  band(pearl,skirt,[3.235,1.20,6.41,2.35],[3.36,1.273,6.63,2.53],
   [3.49,1.309,6.70,2.65],[3.61,1.323,6.68,2.74],
   [3.76,1.335,6.49,2.89],ledBase)
  add(skin(cab,z,[ledBase,ledTop]),0x002fff,light)
  band(pearl,ledTop,bottom)
  band(null,bottom,[4.19,1.348,5.58,2.78],[4.54,1.339,4.85,2.24],
   [4.85,1.304,4.26,1.8],top)
  band(pearl,top,[5.175,1.185,3.72,1.36],[5.275,1.072,3.53,1.24],
   [5.345,.911,3.38,1.10],[5.415,.62,3.22,.97],[5.45,.24,3.14,.91],
   [5.455,.001,3.13,.9])
  block(0,3.07,z,1.97,.22,8.51,ink,.093)
  // Dark vestibule ends, illuminated ceiling and paired seats behind real glass.
  block(0,3.87,z,2.55,.16,7.2,ink)
  if(cab){
   add(new T.CylinderGeometry(1.20,1.20,.115,32).scale(1,1,1.77).translate(0,3.877,z+cab*3.63),ink)
  }
  block(0,5.15,z,1.95,.13,5.71,trim)
  for(const end of [-1,1]){
   if(end!==cab)block(0,4.25,z+end*4.24,2.18,1.71,.14,ink,.055)
   for(const side of [-1,1]){
    block(side*.84,5.07,z+end*1.55,.072,.042,3.05,0xffe3ad,0,light)
    for(const t of [.31,.97,2.63]){
     block(side*.81,4.015,z+end*(t+.21),.58,.148,.44,0x254757,.052)
     block(side*.81,4.19,z+end*t,.61,.65,.16,0x31636b,.075)
     block(side*.81,4.49,z+end*t,.51,.13,.175,0xbf966b,.06)
    }
   }
  }
  // Door reveals follow the curved bodyside instead of interrupting the ribbon.
  for(const side of [-1,1]){
   for(const end of [-1,1]){
    const door=z+end*1.71
    for(const offset of [-.67,0,.67]){
     const seam=[[1.275,3.36],[1.311,3.49],[1.325,3.61],[1.337,3.76],[1.346,3.965],
      [1.35,4.19],[1.341,4.54],[1.306,4.85],[1.257,5.05]]
     const path=seam.map(([x,y])=>new T.Vector3(x*side,y,door+offset))
     add(new T.TubeGeometry(new T.CatmullRomCurve3(path),14,.008,5,false),trim)
    }
    block(side*1.275,3.36,door,.018,.015,1.34,trim)
    block(side*1.258,5.05,door,.02,.021,.92,0xd1f5f8,0,light)
   }
  }
  if(cab<1)block(0,4.19,z+4.5,2.31,2.04,.46,ink,.19)
  if(cab){
   // A narrow return at each tip holds a flush light ribbon.
   const path=[]
   for(let k=-24;k<=24;k++){
    const a=k*1.47/24
    path.push(new T.Vector3(1.313*Math.sin(a),3.56,z+cab*(4.00+2.68*Math.cos(a))))
   }
   const curve=new T.CatmullRomCurve3(path)
   add(new T.TubeGeometry(curve,56,.03,8,false),trim)
   const ribbon=path.map(p=>new T.Vector3(p.x*1.013,p.y,z+(p.z-z)*1.004))
   add(new T.TubeGeometry(new T.CatmullRomCurve3(ribbon),56,.02,8,false),cab<0?0xc0f2fd:0xff6645,light)
   // The route code sits inside the windshield, below the brow.
   block(0,4.92,z+cab*3.836,1.19,.27,.105,ink,.05)
   const line=['1000101110010','1101101010110','1010101010010','1000101010010','1000101110111']
   line.forEach((row,y)=>[...row].forEach((lit,x)=>{
    if(lit==='1')block(cab*(x-6)*.052,5.003-y*.045,z+cab*3.892,.04,.035,.009,0xb4fefe,0,light)
   }))
  }
 }
 const body=new T.Group()
 for(const [material,parts] of pieces)body.add(new T.Mesh(mergeVertices(mergeGeometries(parts)),material))
 body.scale.set(.67,.8,.62)
 body.position.set(trackX,trackTop-.8*2.96,shuttleZ(0))
 return body
}
