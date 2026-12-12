import {porcelain} from './porcelain.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Each shop keeps the same service height (.779 m) and clear promenade width.
const sets={
 coffee:[-5.8,-9.3,4.2],
 ice:[-21.5,13.4,-72],
 vinyl:[-24.6,-31,-46.7,-50.4],
 bread:[-55,-58]
}
export const tables=Object.values(sets).flat().sort((a,b)=>b-a)
const brass=0xbc9058, ink=0x303839, ivory=0xf2efe4, oak=0xc99460, walnut=0x814931
const tau=Math.PI*2
const vec=p=>new T.Vector3(...p)
const round=(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,1,r)
const turned=(points,n=48)=>new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),n)
const tube=(path,r,steps=20)=>new T.TubeGeometry(new T.CatmullRomCurve3(path.map(vec)),steps,r,8)
function rod(a,b,r,s=r){
 const from=vec(a),to=vec(b),axis=to.clone().sub(from)
 const g=new T.CylinderGeometry(s,r,axis.length(),12)
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()))
 return g.translate(...from.lerp(to,.5).toArray())
}

// Batch by finish. Texture coordinates stay in the stock's local frame, even
// for a chair turned away from the table. Share each design across its shops.
function kit(){
 const parts=new Map()
 function add(finish,tint,geometry,x=0,y=0,z=0){
  const g=geometry.index?geometry.toNonIndexed():geometry
  const {position,uv,normal}=g.attributes
  // Follow the stock: vertical legs, the curved back, or a horizontal plank.
  if(finish==='wood')g.computeBoundingBox()
  const size=g.boundingBox?.getSize(new T.Vector3())
  const upright=size && size.y>size.z && size.y>size.x
  const color=new T.Color(tint),rgb=new Float32Array(position.count*3)
  for(let i=0;i<position.count;i++){
   const u=position.getX(i),v=position.getY(i),w=position.getZ(i)
   const shade=.79+.21*normal.getY(i)
   rgb[3*i]=color.r*shade
   rgb[3*i+1]=color.g*shade
   rgb[3*i+2]=color.b*shade
   if(finish==='wood'){
    const along=upright?v:w
    const cross=upright?u+w*.72:u+v*.82
    uv.setXY(i,along+z,cross+x+y*.77+(parts.get(finish)?.length??0)*.137)
   }else if(finish==='stone'||finish==='fabric'){
    uv.setXY(i,u+v*.57+x,w+v*.82+z)
   }
  }
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  if(!parts.has(finish))parts.set(finish,[])
  parts.get(finish).push(g.translate(x,y,z))
 }
 function install(ctx,name,poses){
  for(const [finish,pieces] of parts){
   const id=name+'-'+finish
   ctx.shapes[id]=mergeGeometries(pieces)
   ctx.decor[id]=ctx.materials[finish]
   for(const [x,z,yaw=0] of poses)ctx.put(0xffffff,x,0,z,1,1,1,0,id,yaw)
  }
 }
 return {add,install}
}

// Seeded aggregate in the stone and fine interlocking yarn on the cushions.
// Both are generated once, with mipmaps for the long view down the arcade.
function pattern(fabric){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const c=canvas.getContext('2d')
 let state=152
 const rnd=()=> (state=state*16807%2147483647)/2147483647
 c.fillStyle=fabric?'#b8b8b8':'#ededeb'
 c.fillRect(0,0,512,512)
 if(fabric){
  for(let i=0;i<512;i+=4)for(let j=0;j<512;j+=4){
   const vertical=(i+j)%8===0
   c.fillStyle='rgba(255,255,255,'+(.42+.56*rnd())+')'
   c.fillRect(i,j,vertical?2:4,vertical?4:2)
  }
 }else{
  for(let i=0;i<5500;i++){
   const x=rnd()*512,y=rnd()*512,r=.35+3.7*rnd()**5
   c.fillStyle=['#e3d8ca','#fff','#c9cacc','#fff','#ab9e8e','#777f78'][i%6]
   c.beginPath()
   for(let k=0;k<5;k++){
    const a=k*tau/5,d=r*(.44+.62*rnd())
    c.lineTo(x+d*Math.sin(a),y+d*Math.cos(a))
   }
   c.fill()
  }
 }
 const tex=new T.CanvasTexture(canvas)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.repeat.setScalar(fabric?4:1.35)
 tex.anisotropy=4
 tex.colorSpace=T.SRGBColorSpace
 return tex
}

function joinery(grain){
 const wood=new T.MeshStandardMaterial({vertexColors:true,roughness:.57,map:grain})
 wood.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   vMapUv+=fract(instanceMatrix[3].zx*vec2(.417,.621));
  `)
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   // The veneer is a linear grain mask over each species' own base colour.
   float pore=texture2D(map,vMapUv).r-.449;
   float grainAO=texture2D(map,vMapUv*vec2(.42,.74)).r-.449;
   diffuseColor.rgb*=clamp(.91+6.6*pore+2.7*grainAO,.32,1.43);
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor-pore*1.55,.45,.68);
  `).replace('#include <opaque_fragment>',`
   // Compress only direct glints on the varnish in the low morning sun.
   outgoingLight-=reflectedLight.directSpecular*.72;
   #include <opaque_fragment>
  `)
 }
 return wood
}

// The 8 cm pavement bake resolves the furniture as a whole. Only contact
// within a few centimetres of the feet needs a finer, soft occlusion layer.
function footShadows(ctx){
 const patches=[]
 function contact(pose,x,z,width,depth,strength){
  const [cx,cz,yaw=0]=pose
  const g=new T.PlaneGeometry(width,depth).rotateX(-Math.PI/2)
  g.translate(x,0,z).rotateY(yaw).translate(cx,.007,cz)
  g.setAttribute('density',new T.Float32BufferAttribute(Array(4).fill(strength),1))
  patches.push(g)
 }
 function install(){
  ctx.shapes.footShade=mergeGeometries(patches)
  ctx.decor.footShade=new T.ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
   vertexShader:`
    attribute float density;
    varying vec3 patchUV;
    void main(){
     patchUV=vec3(uv-.5,density);
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec3 patchUV;
    void main(){
     float r=length(patchUV.xy);
     float shade=.58*(1.-smoothstep(.07,.23,r))+.42*(1.-smoothstep(.08,.5,r));
     gl_FragColor=vec4(.028,.019,.012,shade*patchUV.z);
    }`
  })
  ctx.put(0xffffff,0,0,0,1,1,1,0,'footShade')
 }
 return {contact,install}
}

function tableside(ctx,style,places){
 const table=kit(),chair=kit()
 const gelato=style==='ice',bakery=style==='bread',vinyl=style==='vinyl'
 const top=table.add,seat=chair.add
 const trim=gelato?0x98bcb1:brass
 if(bakery){
  for(let j=-2;j<=2;j++)top('wood',j%2?oak:0xd4a774,round(.18,.048,.81,.009),j*.185,.755,0)
  for(const d of [-1,1]){
   top('metal',ink,round(.81,.044,.05,.009),0,.71,d*.25)
   for(const l of [-1,1]){
    top('wood',oak,rod([.36*l,.02,d*.311],[.30*l,.72,d*.25],.024,.039))
    top('metal',ink,rod([.36*l,.004,d*.311],[.36*l,.041,d*.311],.027))
   }
  }
 }else{
  const r=gelato?.444:.466
  if(vinyl){
   top('stone',0x45575b,round(.931,.047,.814,.022),0,.7555)
   top('metal',brass,round(.892,.016,.778,.007),0,.724)
   top('metal',ink,round(.864,.026,.752,.012),0,.708)
  }else{
   top(gelato?'stone':'wood',gelato?ivory:walnut,
    turned([[0,.727],[r-.032,.727],[r-.004,.747],[r,.756],[r,.772],[r-.007,.779],[0,.779]],72))
   top('metal',trim,turned([[r-.009,.743],[r+.001,.753],[r+.001,.759],[r-.005,.76]],72))
  }
  const base=gelato?ivory:ink
  top(gelato?'glaze':'metal',base,turned([[0,.008],[.255,.008],[.269,.019],[.263,.036],
   [.183,.058],[.116,.093],[.082,.14],[.06,.208],[.051,.36],[.061,.605],[.078,.666],[.146,.701],[.218,.723],[.218,.732],[0,.732]]))
  top('metal',trim,new T.CylinderGeometry(.063,.064,.027,40),0,.205)
  if(vinyl)for(let i=0;i<24;i++){
   const a=i*tau/24
   top('metal',brass,rod([.061*Math.cos(a),.21,.061*Math.sin(a)],[.06*Math.cos(a),.657,.06*Math.sin(a)],.003))
  }
 }
 const cover=gelato?0x68a99c:bakery?0xe2c69a:vinyl?0xbf633b:0x657e63
 const frame=bakery?oak:vinyl?ink:walnut
 const finish=vinyl?'metal':'wood'
 // Upholstery rests on a separate frame. The four feet splay away from the sitter.
 for(const a of [-1,1])for(const d of [-1,1]){
  const x=.201*a,z=.198*d
  seat(gelato||vinyl?'metal':'wood',gelato?0x698378:frame,
    rod([x,.015,z],[a*.145,.431,d*.145],gelato||vinyl?.012:.017,gelato?.019:.026))
  seat('metal',trim,rod([x,.004,z],[x,.036,z],.017,.018))
 }
 if(bakery){
  seat('wood',oak,round(.46,.048,.463,.023),0,.414)
  seat('fabric',cover,round(.436,.071,.443,.034),-.008,.466)
 }else{
  seat(gelato?'glaze':finish,gelato?ivory:frame,turned([[0,.39],[.19,.39],[.228,.406],[.236,.424],[.234,.441],[0,.441]]))
  seat('fabric',cover,turned([[0,.434],[.192,.434],[.21,.443],[.215,.463],[.207,.491],[.195,.499],[0,.504]]),-.008)
  seat('fabric',cover,new T.TorusGeometry(.214,.003,5,40).rotateX(Math.PI/2),-.008,.469)
 }
 if(gelato){
  // A flared porcelain shell wraps the sides, cut down towards the front.
  const bowl=turned([[.213,0],[.238,.023],[.244,.107],[.264,.28],[.266,.352],[.26,.364],
    [.247,.368],[.237,.361],[.235,.293],[.216,.1],[.207,.036],[.213,0]],56)
  const p=bowl.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),rise=T.MathUtils.smoothstep(x,-.219,.223)
   p.setXYZ(i,x+p.getY(i)*.075,.411+p.getY(i)*(.076+rise),p.getZ(i))
  }
  bowl.computeVertexNormals()
  seat('glaze',ivory,bowl)
  const pad=new T.Shape()
  pad.absarc(0,0,.224,-.82,.82,false)
  pad.absarc(0,0,.192,.82,-.82,true)
  pad.closePath()
  const inset=new T.ExtrudeGeometry(pad,{depth:.135,bevelSize:.008,bevelThickness:.009,bevelSegments:3,curveSegments:14})
  seat('fabric',cover,inset.rotateX(Math.PI/2).rotateZ(-.11),-.061,.697)
 }else if(bakery){
  // Curved ash uprights, a tensioned woven back, and a rounded matching rail.
  for(const d of [-1,1])seat('wood',oak,rod([.183,.423,d*.207],[.251,.86,d*.214],.021))
  for(let i=-9;i<=9;i++){
   const z=i*.021,x=.248-.94*z*z
   seat('wood',i%2?0xc1874a:0xe5bc80,rod([x,.581,z],[x+.033,.824,z],.007))
  }
  for(const y of [.585,.828]){
   const x=y>.7?.28:.25
   seat('wood',oak,tube([[x-.045,y,-.214],[x,y,0],[x-.045,y,.214]],.023))
  }
 }else{
  const material=vinyl?'fabric':'wood'
  // Horseshoe backrail and two curved supports.
  const arc=new T.Shape()
  arc.absarc(-.033,0,.305,-1.45,1.45,false)
  arc.absarc(-.033,0,.265,1.45,-1.45,true)
  arc.closePath()
  const rail=new T.ExtrudeGeometry(arc,{depth:vinyl?.15:.075,bevelSize:.009,bevelThickness:.01,bevelSegments:3,curveSegments:18})
  seat(material,vinyl?cover:frame,rail.rotateX(Math.PI/2),0,.814)
  for(const d of [-1,1]){
   seat(finish,frame,tube([[.176,.404,d*.17],[.223,.566,d*.184],[.205,.76,d*.176]],.018))
   seat('metal',brass,rod([.02,.407,d*.206],[.025,.757,d*.273],.011))
  }
  if(!vinyl)for(const d of [-1,1])seat('wood',frame,rod([.195,.414,0],[.226,.773,d*.157],.014))
 }
 const chairs=[]
 for(const z of places)for(const side of [-1,1]){
  const occupied=z===-21.5&&side===-1
  chairs.push([occupied?5.29:5.29+.05*Math.sin(z+side),z+side*.68,
   occupied?Math.PI/2-.11:-side*Math.PI/2+.23*Math.sin(z*3+side)])
 }
 for(const pose of chairs){
  for(const a of [-1,1])for(const d of [-1,1])ctx.contact(pose,.201*a,.198*d,.217,.217,.64)
  ctx.contact(pose,0,0,.91,.87,.21)
 }
 const desks=places.map(z=>[5.29,z])
 for(const pose of desks){
  if(bakery){
   for(const a of [-1,1])for(const d of [-1,1])ctx.contact(pose,.36*a,.311*d,.237,.237,.61)
  }else ctx.contact(pose,0,0,1.04,1.04,.71)
 }
 table.install(ctx,style+'Desk',desks)
 chair.install(ctx,style+'Seat',chairs)
}

// Sweep the seat and back around the same shallow arc. Hold the centre level
// for seated visitors, then lift the tips and turn them towards the river.
function ribbon(w,h,span,r,x,y,tilt,lift){
 const a=w/2,b=h/2
 const path=new T.Shape()
 path.moveTo(-a+r,-b)
 path.lineTo(a-r,-b).quadraticCurveTo(a,-b,a,-b+r)
 path.lineTo(a,b-r).quadraticCurveTo(a,b,a-r,b)
 path.lineTo(-a+r,b).quadraticCurveTo(-a,b,-a,b-r)
 path.lineTo(-a,-b+r).quadraticCurveTo(-a,-b,-a+r,-b)
 const g=new T.ExtrudeGeometry(path,{depth:span*2,steps:40,curveSegments:3,bevelEnabled:false})
 g.rotateZ(tilt).translate(x,y,-span)
 const {position:p,normal:n}=g.attributes
 for(let i=0;i<p.count;i++){
  const t=p.getZ(i)/1.47
  p.setX(i,p.getX(i)-.105*t*t)
  p.setY(i,p.getY(i)+lift*t**6)
  const nz=n.getZ(i)+(.21*t*n.getX(i)-6*lift*t**5*n.getY(i))/1.47
  n.setZ(i,nz)
 }
 g.normalizeNormals()
 return g
}
function blade(shape,depth,bevel){
 return new T.ExtrudeGeometry(shape,{depth:depth-2*bevel,curveSegments:10,
  bevelSegments:3,bevelSize:bevel,bevelThickness:bevel}).translate(0,0,bevel-depth/2)
}

function riverBench(ctx,centres){
 const {add,install}=kit()
 const pearl=0xe1e6df,glass=0x183435,light=0xb5fff4
 // Recess the plinth, letting the underside taper into a pair of swept feet.
 const fin=new T.Shape()
 fin.moveTo(.45,.3).lineTo(1.16,.3)
 fin.bezierCurveTo(1.02,.27,.79,.19,.88,.1)
 fin.lineTo(.982,.037).lineTo(.662,.037)
 fin.bezierCurveTo(.478,.088,.675,.207,.45,.3)
 for(const d of [-1,1]){
  add('glaze',pearl,blade(fin,.45,.019).rotateY(-d*Math.PI/2),.015)
  add('metal',ink,round(.48,.036,.385,.017),.012,.02,d*.814)
  add('metal',brass,round(.446,.009,.344,.004),.017,.039,d*.817)
 }
 add('metal',glass,ribbon(.656,.094,1.385,.042,.008,.313,0,.105))
 add('glaze',pearl,ribbon(.816,.115,1.45,.052,-.016,.359,0,.102))
 add('metal',glass,ribbon(.038,.045,1.432,.017,-.413,.364,0,.102))
 add('opal',light,ribbon(.011,.011,1.418,.005,-.431,.366,0,.102))
 for(let i=0;i<8;i++){
  add('wood',[0x9c6137,0xab7140,0xa56839][i%3],ribbon(.088,.042,1.328,.009,i*.093-.347,.43,0,.082))
 }
 // A second blade bridges the end caps, leaving daylight above the seat.
 add('glaze',pearl,ribbon(.109,.322,1.404,.051,.333,.792,-.28,.074))
 add('metal',glass,ribbon(.061,.27,1.344,.029,.281,.791,-.28,.074))
 for(let i=-1;i<=1;i++){
  add('wood',[0x76472b,0x8b522e,0x804927][i+1],ribbon(.045,.071,1.327,.012,.25+.022*i,.794+.077*i,-.28,.074))
 }
 add('metal',glass,ribbon(.019,.071,1.35,.009,.385,.78,-.28,.074))
 add('opal',light,ribbon(.007,.009,1.31,.003,.398,.786,-.28,.074))
 const wing=new T.Shape()
 wing.moveTo(-.497,.46)
 wing.bezierCurveTo(-.455,.593,-.292,.723,-.11,.724)
 wing.bezierCurveTo(.192,.717,.153,.994,.294,.994)
 wing.bezierCurveTo(.378,.994,.303,.658,.294,.5)
 wing.quadraticCurveTo(.288,.408,.173,.408)
 wing.lineTo(-.441,.408).quadraticCurveTo(-.514,.408,-.497,.46)
 const gap=new T.Path()
 gap.moveTo(-.312,.513)
 gap.bezierCurveTo(-.317,.63,-.034,.62,.082,.702)
 gap.quadraticCurveTo(.224,.817,.176,.58)
 gap.quadraticCurveTo(.154,.51,.072,.51)
 gap.closePath()
 wing.holes.push(gap)
 for(const d of [-1,1]){
  const z=d*1.397
  add('glaze',pearl,blade(wing,.155,.017),0,0,z)
  add('metal',glass,new T.CylinderGeometry(.052,.053,.014,40),-.115,.74,z)
  add('opal',light,new T.TorusGeometry(.038,.0019,6,40).rotateX(Math.PI/2),-.115,.748,z)
  add('metal',brass,new T.CylinderGeometry(.008,.008,.002,20),-.115,.748,z)
 }
 const benches=centres.map(z=>[5,z])
 for(const pose of benches)for(const d of [-1,1])ctx.contact(pose,.012,d*.814,1.05,.93,.59)
 install(ctx,'riverBench',benches)
}

export function outdoor(put,shapes,decor,polished,grain,centres){
 const surface=(metalness,roughness)=>new T.MeshStandardMaterial({vertexColors:true,metalness,roughness})
 const fabric=surface(0,.86),stone=surface(.02,.48)
 fabric.map=pattern(true)
 fabric.bumpMap=fabric.map
 fabric.bumpScale=.0007
 stone.map=pattern(false)
 stone.roughnessMap=stone.map
 stone.roughness=.57
 // Resolve the soft rim of the seat and the nap at grazing incidence.
 fabric.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float rim=1.-abs(dot(normal,normalize(vViewPosition)));
   outgoingLight+=vec3(.091,.075,.056)*rim*rim;
   #include <opaque_fragment>
  `)
 }
 const materials={wood:joinery(grain),stone,fabric,metal:surface(.76,.29),glaze:porcelain()}
 // Circumferential tool marks in the turned brass and dark metal stems.
 materials.metal.onBeforeCompile=s=>{
  s.vertexShader='varying float heightM;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   heightM=position.y;
  `)
  s.fragmentShader='varying float heightM;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float fine=sin(heightM*1950.)*(1.-smoothstep(.0006,.0028,fwidth(heightM)));
   roughnessFactor+=.066*fine+.037*sin(heightM*191.);
   diffuseColor.rgb*=.94+.05*fine;
  `)
 }
 materials.opal=new T.MeshBasicMaterial({vertexColors:true})
 polished.push(materials.metal,materials.glaze,stone)
 const ctx={put,shapes,decor,materials}
 const shadows=footShadows(ctx)
 ctx.contact=shadows.contact
 riverBench(ctx,centres)
 for(const [style,places] of Object.entries(sets))tableside(ctx,style,places)
 shadows.install()
}
