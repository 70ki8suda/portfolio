import {textures} from './assets.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Local +Z is the direction of flight. A single mesh holds the breast, tail,
// primaries and head, so even a flock reflected in the river takes one draw.
function gull(){
 const parts=[]
 function paint(g,color,wing=false){
  const rgb=[]
  for(let i=0;i<g.attributes.position.count;i++){
   if(!wing)g.attributes.uv.setXY(i,.03,.94)
   const p=g.attributes.position
   const c=new T.Color(typeof color==='function'?color(Math.abs(p.getX(i)),p.getZ(i),p.getY(i)):color)
   rgb.push(c.r,c.g,c.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  parts.push(g.toNonIndexed())
 }
 const white=0xf3f2ea
 // Continuous breast, neck and head. The bill has a dark tip and a
 // hooked upper mandible. Separate overlapping tail vanes fan out aft.
 const body=new T.BufferGeometry(),positions=[],indices=[]
 // Sections from the tail to the bill: z, centre y, side and vertical radii.
 const sections=[
  [-.205,.006,.008,.009],[-.142,.005,.043,.033],[-.079,.004,.063,.062],
  [-.018,.003,.073,.078],[.045,.006,.071,.076],[.092,.012,.061,.066],
  [.127,.027,.054,.059],[.155,.052,.048,.054],[.176,.067,.051,.053],
  [.194,.073,.052,.051],[.213,.073,.049,.047],[.231,.071,.039,.038],
  [.245,.068,.025,.022],[.25,.066,.009,.012]
 ]
 const sides=20
 for(const [z,mid,rx,ry] of sections){
  const base=positions.length/3
  for(let i=0;i<sides;i++){
   const a=i*2*Math.PI/sides
   positions.push(rx*Math.cos(a),mid+ry*Math.sin(a),z)
   if(base){
    const u=base+i,v=base+(i+1)%sides
    indices.push(u-sides,v-sides,u,v-sides,v,u)
   }
  }
 }
 body.setIndex(indices)
 body.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 body.setAttribute('uv',new T.BufferAttribute(new Float32Array(positions.length/3*2),2))
 body.computeVertexNormals()
 paint(body,(x,z,y)=>{
  const fade=T.MathUtils.smoothstep
  const mantle=fade(y,-.021,.044)*(1-fade(z,.055,.141))
  return new T.Color(white).lerp(new T.Color(0x9099a1),mantle)
 })
 paint(new T.CylinderGeometry(.008,.016,.074,9).rotateX(Math.PI/2+.073).translate(0,.065,.269),0xf2b343)
 paint(new T.SphereGeometry(1,10,6).scale(.009,.011,.013).translate(0,.059,.3),0xca6825)
 for(let i=-4;i<=4;i++){
  const vane=new T.SphereGeometry(1,6,5).scale(.019,.005,.097)
  vane.translate(0,.011-.001*Math.abs(i),-.088).rotateY(i*.112).translate(0,0,-.129)
  paint(vane,i%2?0xe2e4e4:white)
 }
 for(const side of [-1,1]){
  paint(new T.SphereGeometry(.009,9,6).translate(.048*side,.083,.206),0x9d7953)
  paint(new T.SphereGeometry(.0066,9,6).translate(.051*side,.083,.206),0x161712)
  // Cambered wrist with a swept outer hand. Preserve the texture's
  // cut-out contour, including the individual white-tipped primaries.
  const wing=new T.PlaneGeometry(1,1,28,6)
  const {position:p,uv}=wing.attributes
  for(let i=0;i<p.count;i++){
   const t=uv.getX(i),u=uv.getY(i)
   const span=.012+t*.752
   const shoulder=1-T.MathUtils.smoothstep(t,0,.17)
   const sweep=.11-.033*shoulder+.055*Math.sin(t*4)-.17*t**3
   const arch=.044*(1-shoulder)+.053*Math.sin(t*Math.PI)+.024*Math.sin(u*Math.PI)
   p.setXYZ(i,side*span,arch,sweep-(1-u)*(.262-.093*shoulder))
   uv.setXY(i,.029+t*.944,.22+u*.56)
  }
  wing.computeVertexNormals()
  paint(wing,0xffffff,true)
 }
 return mergeGeometries(parts)
}

// Bend at the shoulder, then let the wrist lag behind the power stroke.
function flock(scene,time){
 const geometry=gull()
 const map=textures.load(new URL('./primaries.webp',import.meta.url).href)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 const material=new T.MeshStandardMaterial({map,side:T.DoubleSide,alphaTest:.45,vertexColors:true,roughness:.82,emissive:0x222121})
 material.onBeforeCompile=s=>{
  s.uniforms.flightTime=time
  s.vertexShader='uniform float flightTime; attribute float phase;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`
   #include <beginnormal_vertex>
   float span=uv.y>.85?0.:max(0.,abs(position.x)-.06);
   float beats=flightTime*(14.8+.56*sin(phase))+phase;
   float effort=smoothstep(-.22,.64,sin(flightTime*1.47+phase)+.22*cos(flightTime*3.1));
   float lift=.14+effort*.56*sin(beats);
   float tip=max(-.46,lift-.19+effort*.34*sin(beats-1.27));
   float roll=sign(position.x)*mix(lift,tip,smoothstep(.26,.35,span))*smoothstep(0.,.04,span);
   objectNormal.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*objectNormal.xy;
  `).replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec2 inner=vec2(cos(lift),sin(lift))*min(.303,span);
   vec2 outer=vec2(cos(tip),sin(tip))*max(0.,span-.303);
   transformed.xy+=vec2(sign(position.x)*(inner.x+outer.x-span),inner.y+outer.y);
  `)
 }
 const offsets=[[0,0,0],[1.78,-.65,-2.7],[-2.38,.25,-4.5]]
 // Stagger the patrols along the river, always on this side of the tram.
 // Centre along Z, turning radius along Z, height, angular speed, initial phase.
 const routes=[[-25,31,5.1,.213,-.045],[-58,33,8.4,.19,4.68],[-13,17,7.6,.272,2.4]]
 const birds=new T.InstancedMesh(geometry,material,offsets.length*routes.length)
 birds.name='River gulls'
 birds.frustumCulled=false
 geometry.setAttribute('phase',new T.InstancedBufferAttribute(Float32Array.from({length:birds.count},(_,i)=>i*4.16),1))
 scene.add(birds)
 const pose=new T.Object3D()
 return t=>{
  for(let i=0;i<birds.count;i++){
   const [cross,rise,lag]=offsets[i%offsets.length]
   const [centre,radius,height,rate,start]=routes[Math.floor(i/offsets.length)]
   const a=start+t*rate+(lag+.54*Math.sin(t*.87+i))/radius
   const x=-17.7+7*Math.cos(a)
   const z=centre+radius*Math.sin(a)
   const yaw=Math.atan2(-7*Math.sin(a),radius*Math.cos(a))
   const y=height+1.52*Math.cos(a*3)+rise+.48*Math.sin(t+i)
   const spacing=cross+.68*Math.sin(t*.61+i*2)
   pose.position.set(x+spacing*Math.cos(yaw),y,z-spacing*Math.sin(yaw))
   pose.rotation.set(.13*Math.sin(a*3),yaw,.5*Math.sin(a)**6+.13*Math.sin(t+i),'YXZ')
   pose.scale.setScalar(.94+.12*Math.cos(i))
   pose.updateMatrix()
   birds.setMatrixAt(i,pose.matrix)
  }
  birds.instanceMatrix.needsUpdate=true
 }
}

// One side of a butterfly. The two lobes and veins share the same hinge.
function butterflyWing(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=192
 const c=canvas.getContext('2d')
 c.strokeStyle='#282227'
 c.lineJoin='round'
 for(const [outline,veins] of [
  ['M3 94 Q46 23 165 13 C202 27 150 95 108 106 L29 122 Z',[[58,55],[106,29],[154,17],[164,56],[141,82]]],
  ['M5 99 Q72 95 129 103 C131 166 58 186 21 152 Z',[[117,127],[89,149],[55,163],[31,155]]]
 ]){
  const path=new Path2D(outline)
  c.fillStyle='#fff'
  c.fill(path)
  c.lineWidth=15
  c.stroke(path)
  c.lineWidth=3.7
  for(const [x,y] of veins){
   c.beginPath()
   c.moveTo(4,104)
   c.quadraticCurveTo(x*.47,98,x,y)
   c.stroke()
  }
 }
 for(const [x,y] of [[160,18],[165,31],[159,50],[151,62],[121,116],[113,131],[98,144],[81,154],[56,160]]){
  c.beginPath()
  c.arc(x,y,3.8,0,Math.PI*2)
  c.fill()
 }
 c.lineWidth=8
 c.beginPath()
 c.moveTo(2,75)
 c.lineTo(2,135)
 c.stroke()
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return map
}

function butterflies(scene,flowers){
 // Choose actual blooms in each stretch of the border, not empty rail gaps.
 const landings=new Map()
 for(const bloom of flowers){
  const key=Math.floor(bloom.z/1.74)
  if(!landings.has(key)||landings.get(key).y<bloom.y)landings.set(key,bloom)
 }
 const perches=Array.from(landings.values())
 const wing=new T.PlaneGeometry(.068,.068,3,2).rotateX(Math.PI/2).translate(.034,0,0)
 const pair=mergeGeometries([wing,wing.clone().scale(-1,1,1)])
 const material=new T.MeshBasicMaterial({map:butterflyWing(),side:T.DoubleSide,alphaTest:.49,toneMapped:false})
 material.onBeforeCompile=s=>{
  s.vertexShader='attribute float fold;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   transformed.xy=vec2(position.x*cos(fold),abs(position.x)*sin(fold));
  `)
 }
 const insects=new T.InstancedMesh(pair,material,perches.length)
 insects.name='Meadow butterflies'
 const angle=new T.InstancedBufferAttribute(new Float32Array(perches.length),1)
 pair.setAttribute('fold',angle)
 const pose=new T.Object3D()
 insects.frustumCulled=false
 perches.forEach((_,i)=>insects.setColorAt(i,new T.Color([0xff9a0e,0xfff5d0,0xf85315,0x33bdff][i%4])))
 scene.add(insects)
 return (t,eye)=>{
  perches.forEach(({x,y,z},i)=>{
   const a=t*(.72+.15*Math.cos(i))+i*2.4
   // As a walker approaches, leave the perch and drift back over the flowers.
   const near=1-T.MathUtils.smoothstep(Math.hypot(eye.x-x,eye.z-z),1.25,3.28)
   const lift=T.MathUtils.lerp(T.MathUtils.smoothstep(Math.cos(a),-.86,-.17),1,near)
   const turn=2*a+.38*Math.sin(1.72*a)+.11*Math.cos(8*a)
   const gust=Math.sin(.33*x+.69*z+2.2*t)
   const flutter=.5+.5*Math.sin((32+4*Math.cos(i))*t+i)
   pose.position.set(x+lift*(1-near)*(.96+1.12*Math.sin(turn)+.24*Math.sin(5*a))+.05*gust,
     y+.43*near+lift*(.81+.32*Math.sin(4*a)+.08*Math.sin(11*a)+.036*flutter),
     z+lift*(1.31*Math.cos(turn)+.22*Math.sin(7*a))-.045*gust)
   pose.rotation.set(.34*Math.sin(4*a),turn+1.54,.47*Math.cos(5*a),'YXZ')
   pose.scale.setScalar(1.24+.24*Math.cos(4*i))
   pose.updateMatrix()
   insects.setMatrixAt(i,pose.matrix)
   angle.setX(i,T.MathUtils.lerp(1.12+.17*Math.sin(3*a),-.23+1.52*flutter,lift))
  })
  angle.needsUpdate=insects.instanceMatrix.needsUpdate=true
 }
}

// Small, folded leaves spiral off the real street trees. Offset their
// release times and let them settle behind the border before cycling.
function leafFall(scene,trees){
 const g=new T.PlaneGeometry(1,1,4,10)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const u=p.getX(i),v=p.getY(i)
  const width=.052*Math.cos(v*Math.PI)
  p.setXYZ(i,u*width,v*.121,.016*Math.abs(u)+.056*v*v)
 }
 g.computeVertexNormals()
 const leaves=new T.InstancedMesh(g,new T.MeshStandardMaterial({
  side:T.DoubleSide,roughness:.83,emissive:0x352405
 }),trees.length*5)
 leaves.name='Windfall'
 leaves.frustumCulled=false
 const pose=new T.Object3D()
 for(let i=0;i<leaves.count;i++){
  leaves.setColorAt(i,new T.Color([0xe2bc53,0x9da843,0xbd8b2f,0xa6ba48][i%4]))
 }
 scene.add(leaves)
 return (t,eye)=>{
  for(let i=0;i<leaves.count;i++){
   const [z,size]=trees[Math.floor(i/5)]
   const progress=(t/(11.5+3*Math.cos(i))+i*.618)%1
   const sway=4.8*progress*Math.PI+i*2.41
   const ground=T.MathUtils.smoothstep(progress,.86,1)
   const fall=Math.min(progress/.87,1)
   const scale=T.MathUtils.smoothstep(progress,0,.06)*(1-ground)
   pose.position.set(-3.8+.74*Math.cos(i*7)+fall*(3.35+Math.sin(i))+.56*Math.sin(sway),
    .025+(1-fall)*(3.88*size+.27*Math.sin(sway*2.3)),
    z-4.28*fall+.52*Math.cos(sway)+1.25*Math.sin(i*5))
   pose.rotation.set(1.57+(1-fall)*Math.sin(sway*2.7),sway,.82*Math.sin(sway*2))
   const clearance=T.MathUtils.smoothstep(pose.position.distanceTo(eye),.21,1.32)
   pose.scale.setScalar(Math.max(.0001,clearance*scale*(.66+.19*Math.sin(i))))
   pose.updateMatrix()
   leaves.setMatrixAt(i,pose.matrix)
  }
  leaves.instanceMatrix.needsUpdate=true
 }
}

export function wildlife(scene,{flowers,trees},time){
 // Keep per-instance animation channels out of the static glTF mesh list.
 const group=new T.Group()
 group.name='Living riverbank'
 scene.add(group)
 const tumble=leafFall(group,trees)
 const glide=flock(group,time)
 const flutter=butterflies(group,flowers)
 return (seconds,eye)=>{
  time.value=seconds
  tumble(seconds,eye)
  glide(seconds)
  flutter(seconds,eye)
 }
}
