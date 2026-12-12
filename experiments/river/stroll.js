import walks from './walks.json'
import {clearance} from './walk.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'

// CC0 meshes from https://mint.gg/free-3d-models/woman-in-casual-clothes
// and https://mint.gg/free-3d-models/chinese-man-in-casual-clothes
const models=[
 new URL('./woman-in-casual-clothes.glb',import.meta.url),
 new URL('./chinese-man-in-casual-clothes.glb',import.meta.url)
]
const {smoothstep,clamp,euclideanModulo}=T.MathUtils

// The two sides of the circuit fit between the basin seat and the courier.
// Widen towards the garden on straight sections, leaving room at the spring.
const north=-73,south=11,span=south-north,radius=.65
const half=span+Math.PI*radius
function route(distance){
 const q=euclideanModulo(distance,half*2)
 const out=q<half
 const s=out?q:q-half
 const angle=Math.max(0,s-span)/radius
 const z=(out?north:south)+(out?1:-1)*(Math.min(span,s)+radius*Math.sin(angle))
 const garden=smoothstep(Math.abs(z+32),3,9)*smoothstep(s,0,6)*(1-smoothstep(s,span-6,span))
 return {x:1.37+(out?-1:1)*radius*Math.cos(angle)-(out?.95*garden:0),z,yaw:angle+(out?0:Math.PI)}
}

// Two separate CMU slow walks, resampled by scripts/river/walk-capture.mjs.
// Each row stores lateral and vertical travel, pelvis yaw, chest yaw and
// roll, then ankle Z/lift/pitch and upper/lower arm angles for each side.
function motion(rows,pose,feet,height,stride){
 const sample=new Float32Array(rows[0].length)
 const limbs=[pose.leftLeg,pose.rightLeg]
 const arms=[pose.leftArm,pose.rightArm]
 const targets=[{},{}]
 function placeFeet(row,moving){
  let bob=-.014+(row[1]*1.24-.021)*moving
  for(let k=0;k<2;k++){
   const j=5+k*5,side=1-2*k
   const foot=targets[k]
   const pitch=row[j+2]*.61*moving
   foot.pitch=pitch
   // Retarget marker heights to the heel and toe of the longer street shoes.
   const edge=pitch>0?.24:-.073
   foot.lift=Math.max(edge*Math.sin(pitch)+.09*(Math.cos(pitch)-1),row[j+1]*moving)
   foot.travel=row[j]*stride*moving
   foot.z=foot.travel-side*.115*row[2]*moving
   // Both legs share the same pelvis. Never stretch one to reach a contact.
   const limit=Math.sqrt(.909**2-foot.z**2)+foot.lift-.91
   bob=Math.min(bob,limit)
  }
  return bob
 }
 // Anticipate each heel strike rather than dropping the pelvis in one frame.
 // Look ahead and behind across the seam and ease into the lowest limits.
 const limits=rows.map(row=>placeFeet(row,1))
 const envelope=limits.map((_,i)=>Math.min(...limits.map((y,j)=>{
  const d=Math.abs(j-i)
  return y+.0013*Math.min(d,rows.length-d)**2
 })))
 const heights=envelope.map((y,i)=>{
  const at=d=>envelope[euclideanModulo(i+d,rows.length)]
  return Math.min(y,(at(-2)+2*at(-1)+3*y+2*at(1)+at(2))/9)-.002
 })
 return (phase,pace)=>{
  const frame=phase*rows.length,i=Math.floor(frame)
  const a=rows[i],b=rows[(i+1)%rows.length]
  for(let j=0;j<a.length;j++) sample[j]=T.MathUtils.lerp(a[j],b[j],frame-i)
  const moving=smoothstep(pace,0,.85)
  const pelvis=sample[2]*moving
  pose.torso.value.set(sample[0]*.84*moving,pelvis,sample[3]*moving,sample[4]*.72*moving)
  const heightAtPhase=T.MathUtils.lerp(heights[i],heights[(i+1)%rows.length],frame-i)
  const bob=Math.min(placeFeet(sample,moving),T.MathUtils.lerp(-.014,heightAtPhase,moving))
  pose.bob.value=bob
  for(let k=0;k<2;k++){
   const j=5+k*5,side=1-2*k
   const {z,lift,pitch,travel}=targets[k]
   arms[k].value.set(-sample[j+3]*.65*moving,-sample[j+4]*.66*moving-.045)
   feet[k].position.set(side*.081,.006,(travel+.022)*height*.5)
   feet[k].scale.z=1-1.6*lift
   const y=.91+bob-lift
   const bend=Math.acos(clamp(Math.hypot(y,z)/.91,0,1))
   const angle=-Math.atan2(z,y)
   limbs[k].value.set(angle-bend,angle+bend,pitch)
  }
 }
}

function gait(m,pose){
 m.customProgramCacheKey=()=>'stroll'
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,pose)
  s.vertexShader=`
   uniform vec3 leftLeg,rightLeg;
   uniform vec2 leftArm,rightArm;
   uniform vec4 torso;
   uniform float bob,turnHead,armEdge;
   mat2 bend(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  `+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float side=sign(position.x);
   float arm=smoothstep(armEdge-.018,armEdge+.017,abs(position.x))*
      smoothstep(-.27,-.205,position.y)*(1.-smoothstep(.41,.61,position.y));
   float hip=(1.-smoothstep(-.24,.065,position.y))*(1.-arm);
   vec3 joint=side>0.?leftLeg:rightLeg;
   vec2 ankle=vec2(-.91,-.055);
   vec2 knee=vec2(-.455,-.055);
   vec2 leg=position.yz;
   leg=ankle+bend((joint.z-joint.y)*smoothstep(.795,.914,-position.y))*(leg-ankle);
   leg=knee+bend((joint.y-joint.x)*smoothstep(.36,.54,-position.y))*(leg-knee);
   leg=bend(joint.x)*(leg-vec2(0.,-.055))+vec2(0.,-.055+side*.115*torso.y);
   transformed.yz=mix(transformed.yz,leg,hip);
   transformed.x-=hip*side*.055*smoothstep(.19,.85,-position.y);

   vec2 swing=side>0.?leftArm:rightArm;
   vec2 elbow=vec2(.155,-.055),shoulder=vec2(.475,-.03);
   vec2 sleeve=elbow+bend((swing.y-swing.x)*(1.-smoothstep(.08,.235,position.y)))*(position.yz-elbow);
   sleeve=shoulder+bend(swing.x)*(sleeve-shoulder);
   transformed.yz=mix(transformed.yz,sleeve,arm);
   // Bring the hand inward as the forearm crosses in front of the jacket.
   transformed.x-=side*arm*(1.-smoothstep(-.14,.19,position.y))*(.026+.042*smoothstep(.02,.29,sleeve.y));
   float upper=max(arm,smoothstep(.025,.39,position.y));
   float head=smoothstep(.56,.735,position.y);
   float twist=mix(torso.y,torso.z,upper)*(1.-hip);
   transformed.xz=bend(mix(twist,turnHead,head))*transformed.xz;
   transformed.xy=bend(torso.w*upper*(1.-head*.7))*transformed.xy;
   transformed.x+=torso.x*max(arm,smoothstep(-.87,.05,position.y));
   transformed.y+=bob;
  `)
 }
}

export function strollers(scene,eye){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const walkers=[]
 const contact=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying vec2 v;
   void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;
   void main(){gl_FragColor=vec4(.032,.024,.013,.66*(1.-smoothstep(0.,.5,length(v))));}`
 })
 const footprint=new T.PlaneGeometry(.37,.54).rotateX(-Math.PI/2)
 const ready=Promise.all(models.map(async(url,index)=>{
  const {scene:model}=await loader.loadAsync(url.href)
  const height=index?1.79:1.655
  const bounds=new T.Box3().setFromObject(model,true)
  const root=new T.Group()
  root.name=index?"Market stroll":"Riverside stroll"
  model.position.y=-bounds.min.y
  const person=new T.Group()
  person.add(model)
  person.scale.setScalar(height/(bounds.max.y-bounds.min.y))
  const pose={
   leftLeg:{value:new T.Vector3()},rightLeg:{value:new T.Vector3()},
   leftArm:{value:new T.Vector2()},rightArm:{value:new T.Vector2()},
   torso:{value:new T.Vector4()},bob:{value:0},turnHead:{value:0},armEdge:{value:index?.235:.239}
  }
  model.traverse(child=>{
   if(!child.isMesh)return
   child.receiveShadow=true
   const m=child.material
   m.roughness=.87
   m.color.multiplyScalar(.79)
   m.emissiveMap=m.map
   m.emissive.setRGB(.113,.1,.085)
   gait(m,pose)
  })
  const feet=[-1,1].map(()=>new T.Mesh(footprint,contact))
  root.add(person,...feet)
  const shade=new T.Mesh(footprint,contact)
  shade.scale.set(2.9,1,1.74)
  shade.position.y=.009
  root.add(shade)
  const speed=index?1.125:.986,stride=index?1.47:1.43,cycle=height*stride*.5
  const animate=motion(walks[index],pose,feet,height,stride)
  let last=0,lag=0,offset=0,pace=1,steer=0,extra=0
  function update(t){
   const dt=t-last
   last=t
   if(dt<0||dt>.25){lag=0;offset=0;pace=1;steer=0;extra=0}
   else lag+=dt*(1-pace)
   const distance=(t-lag)*speed
   const s=(index?half+22:56.5)+distance
   const {x,z,yaw}=route(s)
   const gap=eye.x-x,ahead=(eye.z-z)*Math.cos(yaw)
   const passing=(1-smoothstep(Math.abs(gap),.48,1.13))*(1-smoothstep(Math.abs(ahead),1.25,4.3))
   const side=x>1.4||Math.abs(z+32)>4?-1:1
   const blend=dt>0&&dt<=.25?1-Math.exp(-dt*5):1
   const shift=(passing*side*.72-offset)*blend
   offset+=shift
   const stop=(1-smoothstep(Math.abs(gap-offset),.5,.78))*(1-smoothstep(ahead,.79,1.53))*smoothstep(ahead,-.5,.1)
   pace+=(1-stop-pace)*blend
   root.position.set(x+offset,.006,z)
   // Face the direction of travel when following the garden or stepping
   // aside. Include lateral travel in the gait clock while passing someone.
   const before=route(s-.12),after=route(s+.12)
   const heading=Math.atan2(after.x-before.x,after.z-before.z)
   const lateral=dt>0&&dt<=.25?shift/dt:0
   const forward=speed*pace
   steer+=(clamp(Math.atan2(lateral*Math.cos(heading),Math.max(.4,forward)),-.5,.5)-steer)*blend
   if(dt>0&&dt<=.25)extra+=dt*(Math.hypot(forward,lateral)-forward)
   root.rotation.y=heading+steer
   animate(((distance+extra)/cycle+index*.37)%1,Math.hypot(pace,lateral/speed))
   pose.turnHead.value=.26*Math.sin(.72*t+index*4)*smoothstep(Math.cos(.46*t),-.4,.55)+.075*Math.cos(t*1.64)
  }
  update(0)
  scene.add(root)
  walkers.push({root,update})
 }))
 return {ready,update(t){for(const w of walkers)w.update(t)},
  clear(x,z,from){return walkers.every(({root})=>clearance(x,z,from,root.position,.47))}}
}
