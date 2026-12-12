import {tabby,clearOfTabby} from './tabby.js'
import {strollers} from './stroll.js'
import {directories} from './directory.js'
import {riverAtlas,clearOfAtlas} from './atlas.js'
import {walker,walkButtons} from './walk.js'
import {planters} from './planters.js'
import {storefronts,clearOfShops,paleInterior,herbPots} from './storefront.js'
import {couriers} from './couriers.js'
import {skyline} from './skyline.js'
import {arcade,promenade,clearOfFixtures,polish} from './promenade.js'
import {breeze} from './breeze.js'
import {wildlife} from './wildlife.js'
import {outdoor} from './outdoor.js'
import {furniture} from './furniture.js'
import {crownMaterial} from './crowns.js'
import {clearOfVisitors,staffAndGuests,shopFittings,houseplant} from './cafe.js'
import {buildEstuary} from './estuary.js'
import {buildBank} from './bank.js'
import {arcadeEnamel,pierGlass,displayBay,millwork,estuaryLight,weather,photovoltaic,waterSurface} from './finishes.js'
import {meadow} from './meadow.js'
import {beds,edge,plant,seats} from './planting.js'
import {finishPaving,sunrise} from './morning.js'
import rib from './rib.json'
import {shuttle,shuttleZ,passageClock,trackX,trackTop} from './shuttle.js'
import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {assets,textures as loader} from './assets.js'
export {assets}
const loaded=new Promise((resolve,reject)=>{
 assets.onLoad=resolve
 assets.onError=url=>reject(new Error('Missing texture: '+url))
})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,1,.08,420)
const exporting=import.meta.env.DEV&&location.search==='?export'
const mobile=!exporting&&(matchMedia('(pointer: coarse)').matches||
 (navigator.maxTouchPoints>0&&Math.min(screen.width,screen.height)<=1024))
const renderer=new T.WebGLRenderer({antialias:!mobile})
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.1
const canvas=renderer.domElement
document.body.append(canvas)
// Start crisp. Step down promptly, but only step back up after several
// smooth windows so short changes in the view don't keep resizing the canvas.
// The extra high-DPI tier adds 15% per axis. Keep the previous fallback sizes.
const mobileScales=[1.15,1,.86,.75,.67]
let qualityStep=0,sampleStart=0,frames=0,smoothWindows=0
function adaptResolution(t){
 if(!sampleStart||document.hidden||t-last>750){
  sampleStart=t
  frames=smoothWindows=0
  return
 }
 frames++
 const duration=t-sampleStart
 if(duration<1500)return
 const frameTime=duration/frames
 frames=0
 sampleStart=t
 smoothWindows=frameTime<34?smoothWindows+1:0
 if(frameTime>43&&qualityStep<mobileScales.length-1)qualityStep++
 else if(smoothWindows>=4&&qualityStep>0)qualityStep--
 else return
 resize()
}
function resize(){
 // Bound the back buffer even on high-DPR phones and tablets.
 sampleStart=0
 const {clientWidth:width,clientHeight:height}=document.documentElement
 const baseRatio=mobile
  ?Math.min(devicePixelRatio,1.35,Math.sqrt(640000/(width*height)))
  :Math.min(devicePixelRatio,1.5)
 const ratio=mobile?Math.min(devicePixelRatio,baseRatio*mobileScales[qualityStep]):baseRatio
 canvas.style.width=width+'px'
 canvas.style.height=height+'px'
 renderer.setDrawingBufferSize(width,height,ratio)
 camera.fov=width>height ? 63 : 66
 camera.aspect=width/height
 camera.updateProjectionMatrix()
}
resize()
window.onresize=resize
scene.background=new T.Color(0xb3d5eb)
scene.fog=new T.FogExp2(0xe6e3dc,.00735)
scene.add(new T.HemisphereLight(0xcce1ff,0xeab67d,.68))
const valley=loader.load(new URL('./valley.jpg',import.meta.url).href)
valley.colorSpace=T.SRGBColorSpace
valley.wrapS=T.MirroredRepeatWrapping

const hills=new T.Mesh(new T.SphereGeometry(210,96,48),new T.MeshBasicMaterial({map:valley,side:T.BackSide,fog:false}))
// Sample only the sky and high ridges. No painted architecture in the parallax layers.
hills.material.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
  float altitude=max(0.,(vMapUv.y-.5)*3.14159);
  float height=.413+altitude*.66;
  vec3 ridge=texture2D(map,vec2(vMapUv.x*2.,height)).rgb;
  float haze=1.-smoothstep(.015,.31,altitude);
  diffuseColor.rgb=mix(ridge,vec3(.76,.84,.91),.16*haze);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.61,.93),smoothstep(.74,1.22,height));
 `)
}
hills.rotation.y=-1.63
scene.add(hills)
if(!mobile){
 const env=valley.clone()
 valley.onUpdate=()=>{env.image=valley.image;env.needsUpdate=true;valley.onUpdate=null}
 env.mapping=T.EquirectangularReflectionMapping
 scene.environment=env
}
scene.environmentIntensity=.32
const sun=new T.DirectionalLight(0xffd89a,7.8)
sun.position.set(-54,15,-55)
sun.target.position.z=-22
scene.add(sun,sun.target)
const followSky=sunrise(scene,sun)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=mobile?T.PCFShadowMap:T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-53,right:53,top:53,bottom:-53,near:.1,far:150})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.setScalar(mobile?1536:2048)
sun.shadow.normalBias=.025
let seed=361
const rand=()=> (seed=seed*16807%2147483647)/2147483647
// A sphere around the full shop row covers much of the river. Test the
// narrower bounds as well when there are no reflected cameras to consider.
const streetDetails=[],frustum=new T.Frustum(),viewProjection=new T.Matrix4()
const groups=new Map(),dummy=new T.Object3D()
let onBank=false
const shapes={box:new T.BoxGeometry(),round:new T.CylinderGeometry(.5,.5,1,mobile?14:40)}
shapes.roundPipe=new T.CylinderGeometry(.5,.5,1,12).rotateX(Math.PI/2)
const white=0xfff8e9,glass=0x799699,wood=0x694733,steel=0x495459
function put(color,x,y,z,w,h,d,rot=0,type='box',ry=0){
 dummy.position.set(x,y,z)
 dummy.scale.set(w,h,d)
 // Pitch leafy planes into the canopy so a viewer underneath sees the blade.
 const pitch=type.startsWith('sprig') ? .85+.37*Math.sin(ry*3.2+rot*5.9) : 0
 dummy.rotation.set(pitch,ry,rot,'YXZ')
 dummy.updateMatrix()
 // Tree crowns and bark share shaders on both sides of the river.
 const split=onBank && type!=='twig' && !type.startsWith('canopy')
 const key=type+'-'+color+(split?'-bank':'')
 if(!groups.has(key))groups.set(key,{type,color,onBank,items:[]})
 groups.get(key).items.push(dummy.matrix.clone())
}
// River, quay and paving
put(0x699da3,-85,-.95,-30,160,.1,340)
put(0x757776,6,-.65,-30,22,1.19,160)
// Poly Haven (CC0), surface https://polyhaven.com/a/concrete_floor_02
// Moisture breakup uses the roughness field from https://polyhaven.com/a/stone_tiles_02
function tile(url){
 const tex=loader.load(url)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.repeat.set(3.8,36.2)
 tex.anisotropy=mobile?4:8
 return tex
}
const map=tile(new URL('./diff.jpg',import.meta.url).href)
map.colorSpace=T.SRGBColorSpace
const normalMap=tile(new URL('./nor_gl.jpg',import.meta.url).href)
const roughnessMap=tile(new URL('./rough.jpg',import.meta.url).href)
// Both finishes meet at y=0. A shared edge keeps the timber out of the
// paving depth buffer, including the reflected view at grazing angles.
const pavementCenter=1.6,pavementWidth=12.8
const shopStart=pavementCenter+pavementWidth/2,shopEnd=11.15
const floor=new T.Mesh(new T.PlaneGeometry(pavementWidth,122),new T.MeshStandardMaterial({
 map,normalMap,roughnessMap,normalScale:new T.Vector2(.22,.22),roughness:1,color:0xfff9ef
}))
floor.rotation.x=-Math.PI/2
floor.position.set(pavementCenter,0,-30)
floor.receiveShadow=true
scene.add(floor)
let river
const reflectors=[]
if(mobile){
 // One pass for the whole street. Use the sky for water and wet stone.
 finishPaving(floor,null,roughnessMap,normalMap)
 river=new T.Mesh(new T.PlaneGeometry(158,310),new T.ShaderMaterial({
  uniforms:{sky:{value:valley}},
  vertexShader:'void main() { gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`uniform sampler2D sky;
   void main() {
    vec3 ray=reflect(normalize(worldPoint-cameraPosition),vec3(0.,1.,0.));
    vec2 uv=vec2(atan(ray.z,ray.x)/3.14159+.5,.406+ray.y*.63);
    vec3 reflection=texture2D(sky,uv+ripple*vec2(.08,.32)).rgb;
    gl_FragColor=vec4(mix(vec3(.022,.125,.14),reflection,.47-.33*ray.y),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 river.rotation.x=-Math.PI/2
 river.position.set(-84,-.88,-30)
 waterSurface(river,normalMap,sun)
 scene.add(river)
}else{
 const mirror=new Reflector(new T.PlaneGeometry(pavementWidth,122),{textureWidth:960,textureHeight:512,color:0xe3e4ea,clipBias:.002})
 mirror.rotation.x=-Math.PI/2
 // The reflection is a film on the paving, below mats and contact shadows.
 // Keep both transparent layers out of the depth buffer and in stable order.
 mirror.position.set(pavementCenter,.001,-30)
 mirror.material.depthWrite=false
 mirror.material.polygonOffset=true
 mirror.material.polygonOffsetUnits=-1
 mirror.renderOrder=-1
 mirror.material.transparent=true
 finishPaving(floor,mirror,roughnessMap,normalMap)
 scene.add(mirror)
 // Separate waterline. Exclude the other mirror during each reflection pass.
 river=new Reflector(new T.PlaneGeometry(158,310),{textureWidth:512,textureHeight:256,color:0x999fa5})
 river.rotation.x=-Math.PI/2
 river.position.set(-84,-.88,-30)
 waterSurface(river,normalMap,sun)
 scene.add(river)
 // The shopfront has a single coplanar reflection over all the glass panes.
 const frontage=new Reflector(new T.PlaneGeometry(111.94,3.22),{textureWidth:864,textureHeight:480,color:0xc1d7df,clipBias:.001})
 frontage.position.set(7.894,1.75,-31.5)
 frontage.rotation.y=-Math.PI/2
 frontage.material.transparent=true
 frontage.material.depthWrite=false
 // Always tint the glazing before the reflection and its printed decals.
 frontage.renderOrder=1
 frontage.material.vertexShader='varying vec3 eyeRay;\n'+frontage.material.vertexShader.replace('void main() {',`
  void main(){
   eyeRay=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
 `)
 frontage.material.fragmentShader='varying vec3 eyeRay;\n'+frontage.material.fragmentShader.replace('#include <tonemapping_fragment>',`
  gl_FragColor.a=.035+.68*pow(1.-abs(normalize(eyeRay).x),3.4);
  #include <tonemapping_fragment>
 `)
 scene.add(frontage)
 reflectors.push(river,mirror,frontage)
 for(const self of reflectors){
  const draw=self.onBeforeRender
  self.onBeforeRender=function(...args){
   for(const o of reflectors)if(o!==self)o.visible=false
   try{draw.apply(this,args)}finally{for(const o of reflectors)o.visible=true}
  }
 }
}
shapes.rib=new T.BufferGeometry()
shapes.rib.setAttribute('position',new T.Float32BufferAttribute(rib.xyz,3))
// Blender 4.5 imports custom byte attributes as integers, losing normalized AO.
// Expand only the baking export, leaving the interactive vertex buffer compact.
shapes.rib.setAttribute('occlusion',exporting
 ?new T.BufferAttribute(Float32Array.from(rib.ao,v=>v/255),1)
 :new T.Uint8BufferAttribute(rib.ao,1,true))
shapes.rib.setIndex(rib.indices)
shapes.rib.computeVertexNormals()
// The remeshed jambs define each row. A slight camber changes the reflection
// as the viewer walks past. Avoid casting an opaque patch in the pavement bake.
if(!exporting){
 const cols=5
 const pane=new T.PlaneGeometry(1,1,cols,rib.pane.length-1)
 const p=pane.attributes.position
 rib.pane.forEach(([y,left,right],row)=>{
  for(let i=0;i<=cols;i++){
   const u=i/cols
   p.setXYZ(row*(cols+1)+i,left+(right-left)*u,y,(right-left)*.21*u*(1-u))
  }
 })
 pane.computeVertexNormals()
 shapes.pierGlass=pane
}
shapes.twig=new T.CylinderGeometry(.31,.5,1,mobile?5:9)
const sprigs=loader.load(new URL('./sprigs.webp',import.meta.url).href,()=>renderer.shadowMap.needsUpdate=true)
sprigs.colorSpace=T.SRGBColorSpace
sprigs.anisotropy=4
const flora=loader.load(new URL('./garden.webp',import.meta.url).href,()=>renderer.shadowMap.needsUpdate=true)
flora.colorSpace=T.SRGBColorSpace
for(let q=0;q<4;q++){
 const card=q<2?new T.PlaneGeometry(1,1,mobile?2:4,mobile?1:2):new T.PlaneGeometry()
 if(q<2){
  // Curl the edges away from the midrib. Keep the stem at its attachment.
  const p=card.attributes.position
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),h=p.getY(j)+.5
   p.setZ(j,(q===0?1:-1)*(.57*x*x+.13*h)*h)
  }
  card.computeVertexNormals()
 }
 const uv=card.attributes.uv
 for(let j=0;j<uv.count;j++)uv.setXY(j,(q%2+uv.getX(j))*.5,((q<2?1:0)+uv.getY(j))*.5)
 shapes['spray'+q]=card
 if(q<2)for(let layer=0;layer<2;layer++){
  // Keep the stem on its branch even as the spray fans out into the light.
  const leaf=card.clone(),p=leaf.attributes.position,tex=leaf.attributes.uv
  const offset=layer ? [-.009,.016] : [-.034,.052]
  for(let j=0;j<p.count;j++){
   const h=p.getY(j)+.5
   p.setXYZ(j,p.getX(j)+offset[q],h-.06,p.getZ(j)-.12*h*h)
   tex.setY(j,(layer+h)*.5)
  }
  leaf.computeVertexNormals()
  shapes['sprig'+(layer*2+q)]=leaf
 }
}

shapes.blade=new T.ConeGeometry(.5,1,3,1,true)
const light=0xffb64b,chrome=0xaca99f
const cafe=loader.load(new URL('./bakery.webp',import.meta.url).href)
cafe.colorSpace=T.SRGBColorSpace
cafe.anisotropy=8
shapes.pot=new T.CylinderGeometry(.5,.34,1,16)
shapes.rock=new T.DodecahedronGeometry(.5,mobile?0:1)
shapes.globe=new T.SphereGeometry(.5,14,10)
shopFittings(shapes,put,{white,wood,chrome,steel,light})
shapes.window=new T.PlaneGeometry()
shapes.solar=new T.PlaneGeometry().rotateX(-Math.PI/2)

for(let i=0;i<5;i++)put(chrome,4.6+i*.38,5.94,-30,.19,.19,112,0,'roundPipe')
const chairPoses=[]
arcade(put,shapes,{white,chrome,steel,wood,light})
const {clipStock,...shops}=storefronts(shapes,put,{white,wood,chrome,steel,light,loader})
// Pick out the pale ash of the ice cream and ceramics shops and the
// honey-coloured oak behind the bakery's counter through the shopfronts.
const ash=0xd2bd9e,oak=0xad7950,limed=0xd1d4bf
for(let z=21;z>=-84;z-=7){
 const trim=paleInterior(z)?ash:z===-56?oak:wood
 put(white,0,0,z,1,1,1,0,'rib')
 if(!exporting)put(white,0,0,z,1,1,1,0,'pierGlass')
 put(steel,6.95,.019,z,.59,.038,.422,0,'round')
 put(chrome,6.95,.061,z,.563,.046,.399,0,'round')
 for(let i=0;i<5;i++)put(steel,4.6+i*.38,5.94,z,.226,.226,.16,0,'roundPipe')
 for(let i=0;i<6;i++)put(chrome,-.26+i*.81,6.127,z,.099,.158,.162)
 // Cap the meeting of adjacent ribs once, including the two end bays.
 for(const seam of z===21?[z+3.5,z-3.5]:[z-3.5]){
  put(chrome,2.45,6.137,seam,.147,.16,.147,0,'round')
  put(chrome,6.34,6.137,seam,.18,.16,.18,0,'round')
 }
 for(let i=0;i<36;i++){
  const t=(i+.5)/36,u=1-t
  const x=6.95*u*u*u+20.85*u*u*t+19.35*u*t*t-.32*t*t*t
  const y=-.05*u*u*u+16.95*u*u*t+18.18*u*t*t+6.06*t*t*t
  const dx=-3*u*t-20.31*t*t,dy=17.1*u*u+2.46*u*t
  if(t>.405 && t<.98){
   // Follow the taper of the Blender sweep on its near face, clear of the steel.
   const radius=.075+.163*u+.087*Math.exp(-(((t-.4)/.2)**2))
   put(light,x,y,z+.807*radius,.025,Math.hypot(dx,dy)/36+.014,.016,Math.atan2(-dx,dy))
  }
 }
 for(let k=0;k<9;k++)put(chrome,-.26+k*.81,6.21,z,.045,.085,7)
 for(let k=0;k<7;k++){
  put(white,3.18,6.21,z+k,7,.08,.045)
  for(let l=0;l<6;l++)put(0x87a8b5,.145+l*.81,6.22,z+k+.5,.78,1,.96,0,'solar')
 }
 // End the timber at the steel deck soffit (3.48 m), with no shared strip.
 put(wood,9.4,3.405,z,3.5,.15,7)
 put(wood,(shopStart+shopEnd)/2,-.07,z,shopEnd-shopStart,.14,7)
 put(0x805234,11,1.8,z,.25,3.6,7)
 put(light,9.5,3.29,z,.066,.07,6.95)
 // Alternate open seating, planting and displays between independent shops.
 const bay=Math.abs(z/7)%4
 if(z===-7||z===-56){
  put(trim,9.02,.49,z,.62,.98,5.54)
  put(0xd6ba93,9.02,1,z,.75,.064,5.68)
  put(light,8.69,.926,z,.04,.026,5.51)
  for(let n=0;n<42;n++)put(trim===oak?ash:0xa5734e,8.707,.46,z-2.65+n*.129,.031,.87,.083)
  for(const t of [-1.45,-.61,2.06]){
   put(steel,8.37,.34,z+t,.07,.68,.07,0,'round')
   put(steel,8.37,.031,z+t,.45,.062,.45,0,'round')
   put(wood,8.37,.704,z+t,.41,.077,.41,0,'round')
   put(white,8.83,1.049,z+t,.187,.025,.187,0,'round')
   put(white,8.83,1.105,z+t,.106,.096,.106,0,'pot')
  }
 }
 else {
  put(trim===ash?limed:bay===1?0xab8561:0x866147,10.79,1.69,z,.17,3.38,7)
  for(let i=0;i<26;i++){
   const offset=i*.265-3.32
   if(Math.abs(offset)>2.45)put(trim,10.65,1.68,z+offset,.11,3.36,.034)
  }
  if(bay===2){
   // Keep the bank's seeded planting stable after retiring the old pot array.
   for(let j=0;j<30;j++)rand()
  }else{
   for(let i=0;i<3;i++){
    if(i===1 && (z===-21||z===-49))continue
    const t=z+(i-1)*2.12
    put(trim,9.38,.77,t,1.13,.074,1.13,0,'round')
    put(steel,9.38,.38,t,.095,.76,.095,0,'round')
    put(steel,9.38,.032,t,.54,.06,.54,0,'round')
    put(white,9.36,.9,t,.127,.18,.127,0,'pot')
    put(0xffffff,9.36,1.13,t,.31,.37,1,0,'spray3',-1.57)
    for(const dir of [-1,1]){
     const x=9.38+dir*.71
     chairPoses.push([x,t,(dir===1?0:Math.PI)+.09*Math.sin(t+dir)])
     put(white,9.38+dir*.35,.83,t,.21,.027,.21,0,'round')
     put(white,9.38+dir*.35,.89,t,.11,.1,.11,0,'pot')
    }
   }
  }
 }
 put(trim,9.4,1.65,z-3.48,3.1,3.3,.06)
 if(bay===1){
  const t=z+3.04
  put(0xae7350,8.32,.32,t,.58,.64,.58,0,'pot')
  houseplant(put,shapes,8.32,.64,t)
 }
 for(let k=0;k<4;k++){
  const t=z-3.5+k*1.75
  put(chrome,7.91,.123,t+.875,.085,.246,1.75-.065)
  put(steel,7.9,1.7,t,.088,3.4,.065)
  if(z===21&&k===3)put(steel,7.9,1.7,t+1.75,.088,3.4,.065)
  put(0xb7d1ce,7.91,1.69,t+.875,1.75,3.38,1,0,'window',-Math.PI/2)
  if(bay===2 && k%2===0)continue
  put(steel,8.7,2.9,t,.014,.94,.014)
  put(light,8.7,2.39,t,.32,.32,.32,0,'globe')
  put(0x925e28,8.7,2.53,t,.42,.102,.42,0,'round')
 }
 put(wood,7.8,3.47,z,.24,.33,7)
 put(light,7.66,3.36,z,.032,.045,7)
 put(wood,7.94,3.71,z,.23,.069,7)
 put(chrome,-4.6,.53,z,.064,1.06,.064,0,'round')
 put(chrome,-4.6,.53,z+3.5,.064,1.06,.064,0,'round')

}
for(const y of [.29,.58,1.06])put(chrome,-4.6,y,-30,y===1.06?.09:.026,y===1.06?.09:.026,130,0,'roundPipe')
const airTime={value:0}
const decor=Object.assign(promenade(shapes,put,airTime,loader,map),shops)
const updateBoards=directories(shapes,put,decor)
// One outward-facing sheet per bay keeps the garden visible through the reflections.
decor.fascia=new T.MeshStandardMaterial({color:0x8cb6bd,metalness:.52,roughness:.09,transparent:true,opacity:.21,depthWrite:false})
decor.rib=arcadeEnamel()
decor.pierGlass=pierGlass()
const polished=[decor.shopGlaze,decor.rib,decor.pierGlass,decor.pool,decor.stream,decor.brass,decor.shell,decor.foot,decor.fascia],hidden=[...reflectors]
// Japanese zelkova, Poly Haven CC0 https://polyhaven.com/a/japanese_zelkova_bark
const bark=loader.load(new URL('./zelkova.webp',import.meta.url).href)
const relief=loader.load(new URL('./zelkova-normal.webp',import.meta.url).href)
bark.colorSpace=T.SRGBColorSpace
for(const tex of [bark,relief]){
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.anisotropy=4
}
decor.zelkova=new T.MeshStandardMaterial({
 map:bark,normalMap:relief,normalScale:new T.Vector2(1.2,1.2),roughness:.92,vertexColors:true
})
const planting=plant(put,rand,shapes)
meadow(put,shapes,beds,planting.flowers)
planters(put,shapes,decor,herbPots,map)
// Poly Haven CC0 https://polyhaven.com/a/american_walnut_veneer
const veneer=tile(new URL('./walnut.webp',import.meta.url).href)
veneer.repeat.set(.89,1.12)
outdoor(put,shapes,decor,polished,veneer,seats)
const finishes=furniture(put,shapes,map,chairPoses)
put(0x6a9299,0,-2,-40,360,1,380)
onBank=true
buildEstuary(put,shapes,{white,glass,steel,wood,light,chrome})
put(white,trackX,trackTop-.108,-30,1.96,.216,314)
put(0x34464b,trackX,trackTop-.012,-30,1.72,.026,314)
for(const dir of [-1,1]){
 put(steel,trackX+dir*.68,trackTop+.008,-30,.106,.021,314)
 put(0x15272c,trackX+dir*.79,trackTop,-30,.056,.025,314)
}
for(const x of [trackX-.98,trackX+.98]){
 put(steel,x,trackTop-.102,-30,.054,.073,314)
 put(0xfbb65b,x,trackTop-.042,-30,.058,.026,314)
}
for(let z=124;z>-187;z-=18){
 put(white,trackX,.16,z,.42,2.21,.69)
 put(steel,trackX,-.77,z,.89,.57,1.12)
 put(steel,trackX,trackTop-.26,z,1.84,.12,.96)
 for(const dir of [-1,1])put(white,trackX+.34*dir,trackTop-.67,z,.27,1.05,.51,-dir*.74)
}
buildBank(put,shapes,rand,{white,steel,glass,wood,chrome})
Object.assign(decor,skyline(put,shapes,{white,steel,chrome,valley}))
for(const {type,color,items:onSite,onBank} of groups.values()){
 // Thin dense flower and trailing foliage clusters after generation so that
 // trees, furniture and paths keep the same seeded placement on both tiers.
 const thin=mobile&&/^(bloom|canopyTrail|canopyBed)/.test(type)
 const items=thin?onSite.filter((_,i)=>i%4!==3):onSite
 // Cut-out foliage would bake opaque rectangular shadows.
 if(exporting&&type.startsWith('sprig'))continue
 const isTree=type.startsWith('canopy')
 const bankWindow=onBank && type==='box' && color===glass
 const material=bankWindow?decor.bankGlass:decor[type] ?? (/^(chair|sofa)-/.test(type)?finishes[type.split('-')[1]]:
  isTree?crownMaterial(flora,color,type==='canopyBed'||type==='canopyTrail'):
  ['bread','records','coffee'].includes(type)?displayBay(cafe):
  type==='window'||type==='solar'?new T.MeshStandardMaterial({color,side:T.DoubleSide,transparent:true,opacity:type==='solar'?.24:.14,metalness:.72,roughness:.1,depthWrite:false}):
  color===light?new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(2.4)}):
  type.startsWith('sprig')?new T.MeshStandardMaterial({map:sprigs,alphaTest:.34,side:T.DoubleSide,roughness:.82}):
  type.startsWith('spray')
  ? new T.MeshStandardMaterial({map:flora,alphaTest:.81,side:T.DoubleSide,emissiveMap:flora,emissive:0x656036})
  : new T.MeshStandardMaterial({color,roughness:color===glass?.14:.42,metalness:color===chrome?.88:color===steel||color===glass?.47:.06}))
 if(!onBank && color===chrome){
  material.roughness=.18
  polished.push(material)
 }
 if(type==='window'){
  material.opacity=.038
  material.roughness=.08
  polished.push(material)
 }
 if(type==='folium'||type.startsWith('bloom')||type==='border'){material.side=T.DoubleSide;material.vertexColors=true;material.roughness=.71}
 if(type==='twig')weather(material,'bark',map)
 if(type==='rock')weather(material,'rock',map)
 if([wood,ash,oak,0xb58151,0x805234,0xab8561,0x866147,0xa5734e].includes(color))millwork(material,veneer)
 if(type==='solar')photovoltaic(material)
 if(color===limed||color===oak||color===ash){
  material.emissive.copy(material.color).multiplyScalar(.22)
 }
 if(color===wood || color===0x805234 || color===0xab8561 || color===0x866147){
  material.emissive.setHex(0x492207)
  material.emissiveIntensity=onBank ? .53 : .36
 }
 if(onBank && !bankWindow && !type.startsWith('drum') && !isTree && !type.startsWith('spray') && color!==light && color!==wood && type!=='rock' && type!=='twig'){
  estuaryLight(material,sun)
 }
 if(type.startsWith('sprig')){
  const beam=sun.position.clone().sub(sun.target.position).normalize()
  material.onBeforeCompile=s=>{
   s.uniforms.sunward={value:beam}
   s.fragmentShader='uniform vec3 sunward;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    float glow=pow(max(dot(-normalize(vViewPosition),mat3(viewMatrix)*sunward),0.),3.);
    float tip=smoothstep(.0,.9,fract(vMapUv.y*2.));
    diffuseColor.rgb*=mix(vec3(.29,.36,.28),vec3(.70,.85,.72),tip);
    totalEmissiveRadiance+=diffuseColor.rgb*(.29+1.16*glow)*vec3(1.19,1.,.62);
   `)
  }
 }
 if(type.startsWith('spray')){
  const beam=sun.target.position.clone().sub(sun.position).normalize()
  material.onBeforeCompile=shader=>{
   shader.uniforms.beam={value:beam}
   shader.fragmentShader='uniform vec3 beam;\n'+shader.fragmentShader
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    if(diffuseColor.g > .77 && diffuseColor.r > diffuseColor.g*.73 && diffuseColor.b > diffuseColor.g*.59) discard;
    diffuseColor.rgb *= vec3(.49,.61,.49)*mix(.36,1.,smoothstep(.02,.43,fract(vMapUv.y*2.)));
   `).replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    float glow=pow(max(dot(normalize(vViewPosition),mat3(viewMatrix)*beam),0.),4.);
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(.69,.56,.23)*glow*(.41+.77*smoothstep(.02,.36,fract(vMapUv.y*2.)));
   `)
  }
 }
 if(isTree||type.startsWith('herb')||type.startsWith('bloom')||type==='blade'||type.startsWith('spray')||type.startsWith('sprig'))breeze(material,type,airTime)
 const mesh=new T.InstancedMesh(shapes[type],material,items.length)
 if(type==='shopPrint')mesh.renderOrder=2
 items.forEach((m,i)=>mesh.setMatrixAt(i,m))
 if(mobile&&/^(shop|niche|riverBench|chair-|sofa-|rib|bloom|folium)/.test(type)){
  mesh.computeBoundingBox()
  mesh.boundingBox.expandByScalar(.25)
  streetDetails.push(mesh)
 }
 if(type==='pool'||type==='stream')hidden.push(mesh)
 mesh.receiveShadow=type!=='fascia'
 mesh.castShadow=!isTree && !material.transparent
 scene.add(mesh)
}
const moveCat=tabby(scene,camera.position)
const pedestrians=strollers(scene,camera.position)
const {cast,ready:guestsReady,serve}=staffAndGuests(scene,renderer,airTime)
const ready=Promise.all([guestsReady,pedestrians.ready])
const train=shuttle()
const nextPass=passageClock(train)
scene.add(train)
camera.position.set(1.15,1.62,-5.96)
const portrait=innerWidth < innerHeight
let yaw=portrait ? .878 : .292,pitch=portrait ? .208 : .135,drag=null
const keys=new Set()
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e}
canvas.onpointermove=e=>{
 if(drag?.pointerId!==e.pointerId)return
 yaw-=(e.clientX-drag.clientX)*.004
 pitch=T.MathUtils.clamp(pitch-(e.clientY-drag.clientY)*.004,-1.25,1.25)
 drag=e
}
canvas.onlostpointercapture=()=>drag=null
window.onkeydown=e=>keys.add(e.code)
window.onkeyup=e=>keys.delete(e.code)
const buttons=walkButtons(document.querySelectorAll('nav button'))
function resetInput(){
 keys.clear()
 buttons.reset()
 drag=null
}
window.addEventListener('blur',resetInput)
window.addEventListener('pagehide',resetInput)
document.addEventListener('visibilitychange',resetInput)
// A wider apron at each break in the planting gives access to the rail.
function walkable(x,z,from){
 if(!clearOfAtlas(x,z))return false
 if(!clearOfTabby(x,z,from)||!pedestrians.clear(x,z,from))return false
 if(!clearOfShops(x,z)||!clearOfFixtures(x,z)||!clearOfVisitors(x,z)||x < edge(z)+.31)return false
 if(x < -4.27 || x > 7.35 || z < -76 || z > 15)return false
 if(x>6.32 && Math.abs(z-7*Math.round(z/7))<.62)return false
 for(const center of seats){
  if(Math.abs(x-5)<.84 && Math.abs(z-center)<1.86)return false
 }
 return true
}

// Ambient wildlife lives only in the walk, outside the static architectural export.
const animateWildlife=wildlife(scene,planting,airTime)
const updateAtlas=riverAtlas(scene,polished)
const traffic=new T.Group()
scene.add(traffic)
hidden.push(traffic)
const animateCouriers=couriers(traffic)
for(const fleet of [train,traffic])fleet.traverse(o=>{
 const m=o.material
 if(m?.isMeshPhysicalMaterial||(m?.isMeshStandardMaterial&&m.transparent))polished.push(m)
})
export const startup={report:()=>{}}
const paint=()=>new Promise(resolve=>requestAnimationFrame(resolve))
async function prepareLight(){
 if(mobile){
  // A small sky map keeps the metal and glazing lit without rendering six
  // full views of the city into a cubemap or filtering a full-size panorama.
  const sky=document.createElement('canvas')
  sky.width=512
  sky.height=256
  sky.getContext('2d').drawImage(valley.image,0,0,512,256)
  const env=new T.CanvasTexture(sky)
  env.colorSpace=T.SRGBColorSpace
  env.mapping=T.EquirectangularReflectionMapping
  scene.environment=env
 }
 const images=new Set([valley,normalMap,roughnessMap])
 scene.traverse(({material})=>{
  if(!material)return
  for(const map of [material.map,material.normalMap,material.roughnessMap,material.emissiveMap]){
   if(map?.image&&!map.isVideoTexture)images.add(map)
  }
 })
 let done=0,start=performance.now()
 for(const image of images){
  if(mobile)image.anisotropy=Math.min(image.anisotropy,4)
  renderer.initTexture(image)
  done++
  if(performance.now()-start>10){
   startup.report('textures',done,images.size)
   await paint()
   start=performance.now()
  }
 }
 // Compile subsets against the real scene lighting, without reparenting
 // the objects. Yield between batches even on drivers without parallel compile.
 const compiling=[]
 let readyBatches=0
 const objects=scene.children.filter(o=>!o.isLight)
 const size=Math.ceil(objects.length/8)
 const total=Math.ceil(objects.length/size)
 startup.report('light',0,total)
 for(let i=0;i<objects.length;i+=size){
  const batch=new T.Group()
  batch.children=objects.slice(i,i+size)
  compiling.push(renderer.compileAsync(batch,camera,scene).then(()=>{
   startup.report('light',++readyBatches,total)
  }))
  await paint()
 }
 await Promise.all(compiling)
 if(!mobile){
  startup.report('reflections')
  await paint()
  polish(renderer,scene,polished,hidden)
 }
 renderer.shadowMap.needsUpdate=true
}
let prepared=false
export const settled=Promise.all([loaded,ready]).then(async ()=>{
 if(!exporting){
  startup.report('textures')
  await paint()
  await prepareLight()
  startup.report('view')
  await paint()
  camera.rotation.set(pitch,yaw,0,'YXZ')
  renderAt(0)
 }
 prepared=true
})
const move=walker(camera,walkable)
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let last=0,elapsed=0
renderer.setAnimationLoop(t=>{
 if(!prepared)return
 if(mobile)adaptResolution(t)
 const dt=Math.min((t-last)/1000,.08)
 last=t
 const f=Number(keys.has('KeyW')||keys.has('ArrowUp')||buttons.pressed(0))-Number(keys.has('KeyS')||keys.has('ArrowDown')||buttons.pressed(1))
 const r=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))
 yaw+=dt*(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight')))
 move(dt,f,r,yaw,pitch,reducedMotion.matches,mobile)
 elapsed+=dt
 renderAt(elapsed)
})
function renderAt(elapsed){
 moveCat(elapsed)
 serve(elapsed)
 pedestrians.update(elapsed)
 animateWildlife(elapsed,camera.position)
 const roverZ=animateCouriers(elapsed,camera.position)
 river.material.uniforms.seconds.value=elapsed
 train.position.z=shuttleZ(elapsed)
 updateAtlas(elapsed,train.position.z,reducedMotion.matches,camera.position)
 updateBoards(elapsed,camera.position,roverZ,nextPass,reducedMotion.matches)

 hills.position.copy(camera.position)
 followSky(camera)
 if(!exporting)clipStock(camera.position)
 if(mobile){
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(const mesh of streetDetails)mesh.visible=renderer.shadowMap.needsUpdate||frustum.intersectsBox(mesh.boundingBox)
 }
 renderer.render(scene,camera)
}
if(exporting){
 await Promise.all([loaded,ready])
 const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js')
 const model=new T.Scene()
 for(const child of scene.children)if(child.isInstancedMesh||child===train||child===cast||child===floor)model.add(child.clone())
 const data=await new GLTFExporter().parseAsync(model,{binary:true})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([data]))
 a.download='RiverGardens.glb'
 a.click()
}
