import * as T from 'three'
import {porcelain} from './porcelain.js'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

const {smoothstep,lerp,clamp}=T.MathUtils
const tau=Math.PI*2
const pearl=0xe3eaed,smoke=0x234559,obsidian=0x112630,ice=0xbceaf5
const carbon=0x171b1d,graphite=0x394247

// Collects coloured parts into one indexed mesh. Colour also drives gloss, so
// white shells, smoked visors and tyres share a material and a draw call.
function assembly(){
 const parts=[]
 return {
  add(g,color,alpha){
   const piece=g.index?g.toNonIndexed():g
   piece.deleteAttribute('uv')
   const c=new T.Color(color),size=alpha===undefined?3:4
   const p=piece.attributes.position,data=new Float32Array(p.count*size)
   for(let i=0;i<p.count;i++){
    data.set([c.r,c.g,c.b],i*size)
    if(size===4)data[i*size+3]=alpha
   }
   piece.setAttribute('color',new T.BufferAttribute(data,size))
   parts.push(piece)
  },
  build(){return mergeVertices(mergeGeometries(parts))}
 }
}

// Horizontal sections [height, half width, forward tip, aft tip]. A rounded
// superellipse keeps the silhouette continuous around both ends of the pod.
function pod(sections,power=2){
 const points=[],indices=[],n=56
 for(const [y,w,front,aft] of sections)for(let k=0;k<n;k++){
  const a=tau*k/n,s=Math.sin(a),c=Math.cos(a)
  const scale=(Math.abs(s)**power+Math.abs(c)**power)**(-1/power)
  points.push(w*s*scale,y,(front+aft+(front-aft)*c*scale)/2)
 }
 for(let row=0;row<sections.length-1;row++)for(let i=0;i<n;i++){
  const a=row*n+i,b=row*n+(i+1)%n
  indices.push(a,b,a+n,b,b+n,a+n)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}

// The rim motors, cargo and cameras are enclosed in one lenticular shell.
// Each inlet is circular at the fan, extending into a swept wing inboard.
const hubX=.53,hubZ=.426
function airframe(){
 const body=assembly(),glow=assembly(),rotor=assembly()
 const belly=[-.15,.17,.431,-.404],brow=[.11,.169,.518,-.478]
 body.add(pod([[-.183,.001,.037,.035],[-.181,.052,.16,-.11],[-.166,.129,.339,-.31],belly]),obsidian)
 body.add(pod([belly,[-.126,.212,.539,-.529],[-.087,.249,.645,-.655],
  [-.039,.269,.722,-.758],[-.005,.274,.749,-.793],[.024,.269,.745,-.786],
  [.052,.254,.701,-.729],[.082,.221,.624,-.619],brow]),pearl)
 body.add(pod([brow,[.129,.126,.418,-.337],[.14,.067,.282,-.134],[.144,.001,.11,.109]]),smoke)
 glow.add(pod([[-.152,.168,.427,-.4],[-.147,.178,.449,-.424]]),ice)
 // A fine, flush arc identifies the leading edge even in silhouette.
 const arc=Array.from({length:25},(_,i)=>{
  const a=(i-12)*.091
  return new T.Vector3(.276*Math.sin(a),.003,.777*Math.cos(a)-.022)
 })
 glow.add(new T.TubeGeometry(new T.CatmullRomCurve3(arc),28,.006,6,false),ice)
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const x=sx*hubX,z=sz*hubZ
  const wing=new T.LatheGeometry([[.266,-.031],[.279,-.061],[.3,-.074],[.322,-.072],
   [.347,-.052],[.357,-.019],[.354,.012],[.339,.044],[.311,.059],[.286,.057],[.27,.039],[.263,.012]]
   .map(([r,y])=>new T.Vector2(r,y)),48)
  const p=wing.attributes.position
  for(let i=0;i<p.count;i++){
   const u=p.getX(i)*sx,v=p.getZ(i)*sz
   const facing=(-.82*u-.572*v)/Math.hypot(u,v)
   const join=smoothstep(facing,.54,.995)*smoothstep(Math.hypot(u,v),.279,.357)
   p.setXYZ(i,x+sx*(u-.246*join),p.getY(i)-.025*join,z+sz*(v-.168*join))
  }
  body.add(weld(wing),pearl)
  body.add(new T.LatheGeometry([new T.Vector2(.263,.012),new T.Vector2(.266,-.031)],48)
   .translate(x,0,z),smoke)
  glow.add(new T.TorusGeometry(.296,.006,6,48).rotateX(Math.PI/2)
   .translate(x,-.073,z),sz>0?ice:0xffceb2)
  // A rim-driven fan leaves the hub clear when seen from the promenade.
  for(let k=0;k<11;k++){
   rotor.add(new T.PlaneGeometry(.197,.033).rotateX(-Math.PI/2+.22*sx*sz)
    .rotateY(.39).translate(.176,0,0).rotateY(k*tau/11).translate(x,0,z),smoke,.47)
  }
  rotor.add(new T.RingGeometry(.079,.265,40).rotateX(-Math.PI/2).translate(x,0,z),smoke,.19)
 }
 glow.add(new T.SphereGeometry(.013,12,8).scale(2,1,1).translate(0,.017,-.785),0xff895c)
 return {body:body.build(),glow:glow.build(),rotor:rotor.build()}
}

// Height of the quay lane against Z. It dips beside the canopy, and clears the
// crowns and the bough that reach over the promenade.
const terrain=[[-112,10.6],[-53,10.6],[-44,7.6],[-36,7.6],[-30,9.7],[-23.5,9.6],[-15,6.6],
 [-13.5,6.6],[-8.6,8.3],[0,8.8],[6,9.4],[52,9.4]]
function quayHeight(z){
 let k=1
 while(k<terrain.length-1 && z>terrain[k][0])k++
 const [a,low]=terrain[k-1],[b,high]=terrain[k]
 return lerp(low,high,smoothstep(z,a,b))
}

// Each corridor is a closed circuit: up one lane, around, and down the other.
// Nothing respawns, whichever way the viewer faces.
// squads: distance at t=0, then [lag, inward offset, rise] for every drone.
const north=-112,south=52,run=south-north
const trio=[[0,0,0],[3.1,.42,.5],[6.4,.1,.2]],pair=[[0,0,.1],[3.5,.5,.45]]
const wide=[[0,0,0],[2.6,2.1,.6],[4.3,-1.2,.3]],loose=[[0,0,.2],[3.4,1.7,-.4]]
const corridors=[
 {near:-1.45,far:-8.6,speed:5.2,low:quayHeight,high:11.2,
  squads:[[61,trio],[16,pair],[251,pair],[314,pair]]},
 {near:-13,far:-22.6,speed:6.4,low:()=>14.6,high:19,
  squads:[[56,wide],[12,loose],[243,loose],[283,wide]]}
]

function airTraffic(group){
 const {body,glow,rotor}=airframe()
 const drones=[]
 for(const lane of corridors){
  lane.radius=(lane.near-lane.far)/2
  lane.length=2*(run+Math.PI*lane.radius)
  for(const [start,formation] of lane.squads)
   for(const [lag,inward,rise] of formation)drones.push({lane,start:start-lag,inward,rise})
 }
 const spin={value:0},clock={value:0}
 const lamps=new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(2.7,2.7,2.7)})
 lamps.onBeforeCompile=s=>{
  s.uniforms.clock=clock
  s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <color_vertex>',`
   #include <color_vertex>
   if(position.z<-.5 && abs(position.x)<.1){
    float beat=fract(clock*.83+float(gl_InstanceID)*.37);
    vColor*=.25+2.6*(1.-smoothstep(.05,.13,beat));
   }
  `).replace('#include <begin_vertex>',`
   #include <begin_vertex>
   // Keep the rims about a pixel wide in the distance instead of shimmering.
   float range=distance((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,cameraPosition);
   transformed+=normal*min(.05,max(0.,range-8.)*.0008);
  `)
 }
 const blades=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})
 blades.onBeforeCompile=s=>{
  s.uniforms.spin=spin
  s.vertexShader='uniform float spin;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec2 side=sign(position.xz);
   vec2 hub=side*vec2(${hubX},${hubZ});
   float angle=side.x*side.y*(spin+float(gl_InstanceID));
   float c=cos(angle),s=sin(angle);
   transformed.xz=hub+mat2(c,s,-s,c)*(position.xz-hub);
  `)
 }
 const layers=[[body,porcelain()],[glow,lamps],[rotor,blades]].map(([g,m],i)=>{
  const mesh=new T.InstancedMesh(g,m,drones.length)
  mesh.name=['Delivery drones','Navigation rims','Rotors'][i]
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  // The fleet spans the valley; its first pose is no use as a culling bound.
  mesh.frustumCulled=false
  group.add(mesh)
  return mesh
 })
 // The static shadow map reaches the lower lane, but moving craft never bake into it.
 layers[0].receiveShadow=true
 // One set of transforms serves all three layers.
 for(const mesh of layers.slice(1))mesh.instanceMatrix=layers[0].instanceMatrix

 const pose=new T.Object3D()
 pose.rotation.order='YXZ'
 return t=>{
  clock.value=t%1000
  spin.value=(t*41)%tau
  drones.forEach(({lane,start,inward,rise},i)=>{
   const {near,far,radius,length,speed}=lane
   const bend=Math.PI*radius,mid=(near+far)/2
   const s=T.MathUtils.euclideanModulo(start+speed*t,length)
   const half=s%(length/2),back=s>=length/2
   // First half: south on the near lane and around. Second half mirrors it.
   const a=Math.max(0,half-run)/radius,flip=back?-1:1
   const r=radius-inward
   const x=mid+flip*r*Math.cos(a)
   const z=(back?south-Math.min(half,run):north+Math.min(half,run))+flip*r*Math.sin(a)
   const inner=(1+flip*Math.cos(a))/2
   // Roll in before the turn and level out after it, across the circuit's seam too.
   const centre=run+bend/2
   const gap=Math.abs(T.MathUtils.euclideanModulo(half-centre+length/4,length/2)-length/4)
   const bank=.4*smoothstep(bend/2-gap,-5,2.5)
   const ahead=back?0:inner*(lane.low(z+1)-lane.low(z-1))*.5
   pose.position.set(x+.05*Math.sin(t*.9+i*2),
    lerp(lane.high,lane.low(z),inner)+rise+.06*Math.sin(t*1.7+i*1.9),z)
   pose.rotation.set(.085-.3*ahead+.018*Math.sin(t*1.3+i),-a-(back?Math.PI:0),
    bank+.035*Math.sin(t*1.1+i*2.7))
   pose.scale.setScalar(.97+.05*Math.cos(i*2.1))
   pose.updateMatrix()
   layers[0].setMatrixAt(i,pose.matrix)
  })
  layers[0].instanceMatrix.needsUpdate=true
 }
}

// The lower fairing skirts the wheels, leaving only the rolling edge visible.
// The two eye lights sit just proud of the continuous smoked sensor lens.
const wheelR=.088,wheelX=.173,eyeY=.454
function chassis(){
 const shell=assembly(),glow=assembly(),wheel=assembly()
 const power=2.85
 const base=[.081,.241,.312,-.332],rim=[.127,.294,.378,-.387]
 const sill=[.406,.333,.454,-.441],lid=[.508,.309,.39,-.417]
 shell.add(pod([[.067,.196,.267,-.271],base],power),graphite)
 shell.add(pod([base,[.093,.264,.345,-.358],rim,[.179,.316,.418,-.412],
  [.257,.333,.456,-.433],[.331,.339,.472,-.445],sill],power),pearl)
 shell.add(pod([sill,[.455,.324,.427,-.434],lid],power),obsidian)
 shell.add(pod([lid,[.556,.285,.344,-.387],[.602,.246,.267,-.346],
  [.638,.19,.18,-.282],[.655,.134,.102,-.214],[.665,.072,.026,-.139],
  [.669,.001,-.055,-.056]],power),pearl)
 glow.add(pod([[.125,.295,.38,-.389],[.131,.299,.385,-.393]],power),ice)
 // Bend each indicator to match the visor's rake and horizontal curvature.
 function lens(g,x){
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const u=p.getX(i)+x,v=p.getY(i)
   const w=.324-v*.24
   const z=(.432-v*.506)*(1-Math.abs(u/w)**power)**(1/power)
   p.setXYZ(i,u,eyeY+v,.002+z)
  }
  glow.add(g,ice)
 }
 for(const side of [-1,1]){
  lens(new T.CircleGeometry(.018,32).scale(1,1.41,1),side*.089)
 }
 const tail=new T.TubeGeometry(new T.CatmullRomCurve3(
  Array.from({length:17},(_,i)=>{
   const x=(i-8)*.027
   return new T.Vector3(x,.453,-.004-.434*(1-Math.abs(x/.324)**power)**(1/power))
  })),24,.005,6,false)
 glow.add(tail,0xff9872)
 // Quiet, recessed wheel faces inside a smooth elastomer tread.
 const tyre=[[.002,-.039],[.06,-.039],[.078,-.033],[wheelR,-.017],
  [wheelR,.017],[.078,.033],[.06,.039],[.002,.039]]
 wheel.add(new T.LatheGeometry(tyre.map(([r,y])=>new T.Vector2(r,y)),32).rotateZ(-Math.PI/2),carbon)
 wheel.add(new T.CylinderGeometry(.043,.043,.079,32).rotateZ(Math.PI/2),graphite)
 return {shell:shell.build(),glow:glow.build(),wheel:wheel.build()}
}

// Share normals along the closing seam of the deformed inlet.
function weld(g){
 g.deleteAttribute('uv')
 g.deleteAttribute('normal')
 const welded=mergeVertices(g)
 welded.computeVertexNormals()
 return welded
}

// A timed shuttle between z=14 and z=-76, easing to rest to turn on the spot.
export const deliveryLane={south:14,north:-76}
const route={x:3.05,...deliveryLane,speed:1.1,ramp:1.6,turn:3.4}
route.length=route.south-route.north
route.leg=route.length/route.speed+route.ramp
route.period=2*(route.leg+route.turn)
// Heading back towards the viewer, about 4 m ahead of a strolling viewer after three seconds.
route.offset=route.leg+route.turn+(-14-route.north)/route.speed+route.ramp/2-3
function schedule(clock){
 const {speed,ramp,turn,length,leg,period,offset}=route
 const u=T.MathUtils.euclideanModulo(clock+offset,period)
 const back=u>=period/2,time=u%(period/2)
 let d=speed*(time-ramp/2)
 if(time<ramp)d=speed*time*time/(2*ramp)
 else if(time>=leg)d=length
 else if(time>leg-ramp)d=length-speed*(leg-time)**2/(2*ramp)
 const pivot=T.MathUtils.smootherstep(time,leg,leg+turn)
 return {
  z:back?route.north+d:route.south-d,
  dir:back?1:-1,turning:time>leg,
  swing:Math.sin(Math.PI*pivot),
  yaw:Math.PI*((back?2:1)+pivot),
  travelled:d+(back?length:0)
 }
}

function rover(group){
 const {shell,glow,wheel}=chassis()
 const base=new T.Group()
 base.name='Delivery rover'
 group.add(base)
 const body=new T.Mesh(shell,porcelain())
 body.receiveShadow=true
 const open={value:1}
 const lamps=new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(2.1,2.1,2.1)})
 lamps.onBeforeCompile=s=>{
  s.uniforms.open=open
  s.vertexShader='uniform float open;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   if(position.z>.4 && position.y>.42){
    transformed.y=mix(${eyeY},position.y,open);
    transformed.z+=(position.y-transformed.y)*.51;
   }
  `)
 }
 const wheels=new T.InstancedMesh(wheel,new T.MeshStandardMaterial({vertexColors:true,roughness:.6}),4)
 wheels.receiveShadow=true
 wheels.frustumCulled=false
 // The floor reflector supplies the reflection. This grounds the tyres over it.
 const contact=new T.Mesh(new T.PlaneGeometry(1.3,1.46).rotateX(-Math.PI/2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
  vertexShader:`varying vec2 p;
   void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;
   void main(){
    vec2 q=abs(p)-vec2(.2,.26);
    float d=length(max(q,0.))+min(max(q.x,q.y),0.);
    float core=1.-smoothstep(-.06,.16,d),soft=1.-smoothstep(0.,.43,d);
    gl_FragColor=vec4(.03,.022,.014,.5*core+.34*soft*soft);
   }`
 }))
 contact.position.y=.012
 contact.renderOrder=1
 body.scale.set(1,.91,1.045)
 body.add(new T.Mesh(glow,lamps))
 base.add(body,wheels,contact)

 const pose=new T.Object3D()
 // Whole turns per circuit keep the wheels continuous when the schedule wraps.
 const rollRate=tau*Math.round(2*route.length/(tau*wheelR))/(2*route.length)
 const scrub=Math.round(wheelX/wheelR)
 let last=0,held=0,pace=1
 return (t,eye)=>{
  // Waiting for someone only delays the timetable. A seek returns to absolute time.
  const step=t-last
  last=t
  if(step<0||step>.25){held=0;pace=1}
  else held+=step*(1-pace)
  const {z,dir,turning,swing,yaw,travelled}=schedule(t-held)
  const ahead=turning?Math.abs(eye.z-z):(eye.z-z)*dir
  const lateral=eye.x-route.x
  // Give way by up to 20 cm, always inside the clear strip x=2.35 to 3.65.
  const meeting=smoothstep(ahead,-2,-.6)*(1-smoothstep(ahead,1.8,4.4))
  const room=(1-smoothstep(Math.abs(lateral),1,1.7))*meeting*(1-swing)
  const x=route.x-.2*room*clamp(lateral/.45,-1,1)
  const blocked=(1-smoothstep(Math.abs(eye.x-x),.62,.88))*
   smoothstep(ahead,-.8,-.4)*(1-smoothstep(ahead,1.2,2.7))
  if(step>0)pace=lerp(pace,1-blocked,1-Math.exp(-9*Math.min(step,.25)))
  base.position.set(x,0,z)
  base.rotation.y=yaw
  // The sprung shell moves a few millimetres over the paving joints.
  body.position.y=.0025*Math.sin(travelled*4.8)
  const blink=T.MathUtils.euclideanModulo(t+1.2,4.7)
  open.value=1-.94*Math.max(0,1-Math.abs(blink-.09)/.09)
  for(let i=0;i<4;i++){
   const side=i%2?1:-1
   pose.position.set(side*wheelX,wheelR,i<2?-.18:.18)
   pose.rotation.x=travelled*rollRate-side*scrub*yaw
   pose.updateMatrix()
   wheels.setMatrixAt(i,pose.matrix)
  }
  wheels.instanceMatrix.needsUpdate=true
  return z
 }
}

export function couriers(scene){
 const group=new T.Group()
 group.name='City couriers'
 scene.add(group)
 const fly=airTraffic(group)
 const drive=rover(group)
 return (seconds,eye)=>{
  fly(seconds)
  return drive(seconds,eye)
 }
}
