import {clasp} from './clasp.js'
import {portrait} from './portraits.js'
import {gesture} from './gestures.js'
import * as T from 'three'
import {loadModel} from './assets.js'

// Mint CC0, original pages at https://mint.gg/free-3d-models/<filename without .glb>
// Geometry compressed with meshopt, WebP textures capped at 1024 px.
// Leave the middle of the walkway and the rover lane clear. The last
// field is the clearance radius including the viewer's shoulder width.
const visitors=[
 [new URL('./man-texting-on-phone.glb',import.meta.url),1.76,6.11,-10.85,-1.77,.57],
 [new URL('./couple-holding-hands.glb',import.meta.url),1.8,-2.48,-21.3,-1.93,.95],
 [new URL('./elderly-couple.glb',import.meta.url),1.71,5.18,-40.54,-2.98,.91],
 [new URL('./old-man-sitting-on-bench.glb',import.meta.url),1.356,4.631,-16.57,-1.44,.64],
 [new URL('./shiba-inu-dog.glb',import.meta.url),.61,4.092,-17.65,-.72,.54],
 [new URL('./man-sitting-on-chair.glb',import.meta.url),1.364,5.29,-22.016,-.11,.56]
]
export function clearOfVisitors(x,z){
 return visitors.every(([,,px,pz,,radius])=>Math.hypot(x-px,z-pz)>radius)
}
const residents=[
 ...visitors,
 [new URL('./barista-character.glb',import.meta.url),1.8,9.78,-6.54,-1.0],
 [new URL('./woman-drinking-coffee.glb',import.meta.url),1.67,8.34,-5.87,2.52],
 [new URL('./baker-character.glb',import.meta.url),1.94,9.71,-55.06,-1.36],
 [new URL('./man-reading-a-book.glb',import.meta.url),1.76,8.97,-13.12,-1.86],
 [new URL('./woman-reading-a-book.glb',import.meta.url),1.63,8.76,-41.25,.81],
]

export function staffAndGuests(scene,renderer,time){
 const staff=[]
 const cast=new T.Group()
 cast.name='Coffee house'
 scene.add(cast)
 const contact=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying vec2 p;
   void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;
   void main(){gl_FragColor=vec4(.04,.026,.012,.72*(1.-smoothstep(.04,.5,length(p))));}`
 })
 function grounding(x,y,z,width,depth,angle=0){
  const shadow=new T.Mesh(new T.PlaneGeometry(width,depth),contact)
  shadow.position.set(x,y,z)
  shadow.rotation.set(-Math.PI/2,angle,0,'YXZ')
  scene.add(shadow)
 }
 for(const [z,x] of [[-6.54,9.24],[-5.87,8.8],[-55.06,9.24]])grounding(x,1.034,z,.39,.86)
 for(const z of [-11.01,-16.99]){
  grounding(9.12,.008,z,2.88,1.54)
  for(const x of [8.276,9.964])grounding(x,.011,z,.51,1.09)
 }
 const ready=Promise.all(residents.map(async ([url,height,x,z,yaw,radius])=>{
  const joined=url.pathname.includes('couple-holding')
  const [{scene:person},grip]=await Promise.all([
   loadModel(url),joined?loadModel(new URL('./hands.glb',import.meta.url)):null
  ])
  const bounds=new T.Box3().setFromObject(person,true)
  const center=bounds.getCenter(new T.Vector3())
  const scale=height/(bounds.max.y-bounds.min.y)
  const pivot=new T.Group()
  pivot.name=url.pathname.split('/').pop()
  person.position.sub(center.setY(bounds.min.y))
  pivot.add(person)
  pivot.scale.setScalar(scale)
  pivot.position.set(x,.004,z)
  pivot.rotation.y=yaw
  const server=/barista|baker/.test(pivot.name)
  if(server){
   const coffee=pivot.name.startsWith('barista')
   // Both staff move along the clear strip between counter and shelves.
   staff.push(seconds=>{
    const t=seconds%(coffee?14:18)
    const shift=(a,b)=>T.MathUtils.smoothstep(t,a,b)
    const travel=shift(2,4.84)-shift(8.6,11.5)
    const stepping=shift(1.93,2.5)-shift(4.25,4.92)+shift(8.57,9.14)-shift(10.9,11.55)
    pivot.position.z=z+(coffee?-1.96:-1.38)*travel
    pivot.position.y=.004+.026*stepping*Math.sin(t*10)
    pivot.rotation.y=yaw+(coffee?-1.11:-.82)*(shift(1.5,2.39)-shift(7.77,8.78))
      +.62*(shift(8.18,8.87)-shift(11,11.93))
   })
  }
  let host
  person.traverse(child=>{
   if(!child.isMesh)return
   child.castShadow=!server
   child.receiveShadow=true
   gesture(child,pivot.name,time,z*1.79)
   portrait(child,url)
   if(joined)host=child
   child.material.emissiveMap=child.material.map
   child.material.emissive.setRGB(.096,.075,.055)
   child.material.roughness=.87
   // The coffee drinker faces local +Z. Tint the crown and back of the bob
   // separately from the face, and let the sill occlude light near the floor.
   const position=child.geometry.attributes.position
   const guest=url.pathname.includes('woman-drinking')
   const tint=[]
   for(let i=0;i<position.count;i++){
    const h=position.getY(i),depth=position.getZ(i)
    const ambient=.52+.48*T.MathUtils.smoothstep(h,-1,.39)
    const hair=guest ?
     T.MathUtils.smoothstep(h,.68,.81)*(1-T.MathUtils.smoothstep(depth,.01,.087)*(1-T.MathUtils.smoothstep(h,.92,.97))) : 0
    const v=ambient*(1-.89*hair)
    tint.push(v,v*(1-.31*hair),v*(1-.45*hair))
   }
   child.geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3))
   child.material.vertexColors=true
  })
  if(host){
   const {scene:hands}=grip
   hands.updateMatrixWorld()
   const arms=clasp(host,hands)
   gesture(arms,pivot.name,time,z*1.79)
   host.add(arms)
  }
  // Anchor the four paws separately on the high-contrast wet surface.
  if(url.pathname.includes('shiba')){
   for(const d of [-.223,.212])for(const side of [-.063,.063]){
    const a=x+Math.cos(yaw)*side+Math.sin(yaw)*d
    const b=z-Math.sin(yaw)*side+Math.cos(yaw)*d
    grounding(a,.012,b,.206,.196)
   }
  }
  if(joined){
   // Offset the contact patches with the staggered stance, in model space.
   for(const side of [-1,1])for(const step of [-1,1]){
    const angle=yaw-side*.17
    const u=step*.174, v=.024+step*.113
    const a=x+.9*(Math.cos(yaw)*side*.337+Math.cos(angle)*u+Math.sin(angle)*v)
    const b=z+.9*(-Math.sin(yaw)*side*.337-Math.sin(angle)*u+Math.cos(angle)*v)
    grounding(a,.009,b,.34,.56,angle)
   }
  }else if(radius>.8){
   for(const side of [-.31,.31]){
    const a=x+Math.cos(yaw)*side,b=z-Math.sin(yaw)*side
    grounding(a,.009,b,1.25,1.15)
    grounding(a,.011,b,.74,.72)
   }
  }else{
   grounding(x,.009,z,1.24,1.08)
   grounding(x,.011,z,.64,.68)
  }
  cast.add(pivot)
  renderer.shadowMap.needsUpdate=true
 }))
 ready.catch(error=>console.error('Café model unavailable',error))
 return {cast,ready,serve(seconds){for(const move of staff)move(seconds)}}
}

// Only the goods and the back wall use the original texture. Counter, people,
// lighting and shelves have independent depths when passing the windows.
export function shopFittings(shapes,put,{white,wood,chrome,steel,light}){
 const sections={bread:[.205,.391],records:[.79,.992],coffee:[.545,.775]}
 for(const [name,[left,right]] of Object.entries(sections)){
  const panel=new T.PlaneGeometry()
  const uv=panel.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setX(i,left+(right-left)*uv.getX(i))
  shapes[name]=panel
 }
 const bindings=[0x53463a,0xa16d48,0x3a5458,0xe1c49a,0x724339]
 // Reading lamps on either side of the shelves.
 for(const dir of [-1,1]){
  const end=-14+dir*3.04
  put(wood,9.24,1.85,end+dir*.34,1.27,.075,.18)
  put(steel,9.22,1.79,end+dir*.25,1.14,.054,.078)
  put(light,9.22,1.754,end+dir*.25,1.06,.024,.065)
  put(steel,9.7,3.3,end-dir*.74,.135,.06,.135,0,'round')
  put(0x925e28,9.7,2.52,end-dir*.74,.012,1.55,.012,0,'round')
  put(light,9.7,1.66,end-dir*.74,.284,.284,.284,0,'globe')
  put(0x925e28,9.7,1.75,end-dir*.74,.36,.09,.36,0,'round')
 }
 put(0xb58151,8.71,.34,-12.02,.083,.68,.083,0,'round')
 put(wood,8.71,.685,-12.02,.71,.058,.71,0,'round')
 put(steel,8.71,.021,-12.02,.41,.042,.41,0,'round')
 for(let i=0;i<3;i++)put(bindings[i],8.71,.735+i*.043,-12.02,.22,.042,.3,0,'box',.19*i)
 for(const z of [-7,-56]){
  const shelves=z===-7?['records','coffee','bread']:['bread','bread','coffee']
  for(let i=0;i<3;i++){
   const t=z+(i-1)*2.3
   put(0xffffff,10.8,1.58,t,2.28,3.16,1,0,shelves[i],-Math.PI/2)
   put(wood,10.57,1.62,t-1.15,.52,3.24,.092)
   put(wood,10.5,.555,t,.58,1.11,2.25)
   put(0xb39975,10.46,1.13,t,.69,.062,2.29)
   put(wood,10.57,2.92,t,.52,.09,2.25)
   put(light,10.34,2.855,t,.03,.024,2.16)
   for(let n=0;n<=3;n++)put(0xffffff,10.36,2.95-.085*n,t+.5,.58,.79,1,2.86+n*.2,'spray1',1.3+n*.52)
  }
  // A grinder and a pair of stacks of cups on the bar.
  const t=z+(z===-7?-1.88:1.77)
  put(steel,9.12,1.26,t,.32,.46,.28)
  put(chrome,9.12,1.61,t,.27,.28,.27,0,'pot')
  put(wood,9.12,1.77,t,.29,.043,.29,0,'round')
  for(let j=0;j<2;j++)for(let n=0;n<3+j;n++)
   put(white,9.07,1.085+n*.057,t+.34+j*.16,.12,.103,.12,0,'pot')
 }
}


// Each leaf rolls down from a central rib, with a narrow petiole at its base.
export function houseplant(put,shapes,x,y,z){
 if(!shapes.folium){
  const vertices=[],colors=[],indices=[]
  for(let i=0;i<=20;i++){
   const t=i/20
   const r=.004+.106*Math.pow(Math.max(0,Math.sin((t-.26)*Math.PI/.74)),.69)
   for(let k=-4;k<=4;k++){
    const j=k/4
    vertices.push(.36*t*t+.03*j*r,t-.49*t**4-r*(Math.abs(j)*.34+j*j*.16)+.006*j*Math.sin(i*.8),j*r+.055*t*t)
    const v=.21+.54*t+(j===0 ? .22 : .064*Math.sin(i*2.6+Math.abs(j)*3))
    colors.push(v,v,v*.92)
   }
   if(i===20)break
   for(let a=9*i;a<9*i+8;a++)indices.push(a,a+9,a+1,a+1,a+9,a+10)
  }
  const leaf=new T.BufferGeometry()
  leaf.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  leaf.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  leaf.setIndex(indices)
  leaf.computeVertexNormals()
  shapes.folium=leaf
 }
 put(0x382c1f,x,y+.005,z,.53,.018,.53,0,'round')
 for(let i=0;i<23;i++){
  const f=i/23
  put(i%3?0x426334:0x849646,x+.06*Math.sin(i),y,z+.09*Math.cos(i),.58+.54*f,.93+.94*f+.21*Math.sin(4*i),.65+.19*f,
      -.38+.75*f+.18*Math.cos(7*i),'folium',2.4*i+z)
 }
}
