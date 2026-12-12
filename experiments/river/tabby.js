import {clearance} from './walk.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'

// tabby-walk.glb joins two Mint CC0 models, https://mint.gg/free-3d-models/abyssinian-cat
// (body, smoothed and rigged) and https://mint.gg/free-3d-models/tabby-house-cat (head).
// Rest pose in model units: +Z forward, +Y up, soles at FLOOR.
const K=.235,FLOOR=-.875
const V=(x,y,z)=>new T.Vector3(x,y,z)
const J={
 pelvis:V(0,.08,-.36),spine:V(0,.15,-.1),chest:V(0,.15,.16),neck:V(0,.28,.46),head:V(0,.48,.6),
 t0:V(0,.08,-.5),t1:V(0,-.09,-.655),t2:V(0,-.24,-.81),t3:V(0,-.335,-.95),t4:V(0,-.36,-1.04)
}
const tailTip=V(0,-.375,-1.12)
const feet=[['L',.175],['R',-.175]].flatMap(([side,x])=>{
 J['upper'+side]=V(x*.95,.06,.43);J['fore'+side]=V(x,-.21,.365);J['paw'+side]=V(x,-.7,.415)
 J['thigh'+side]=V(x*.85,.06,-.36);J['shin'+side]=V(x,-.25,-.22);J['mets'+side]=V(x,-.46,-.495);J['toe'+side]=V(x,-.78,-.375)
 return [{side,hind:true,x:x*.86,z:-.375,phase:side==='L'?0:.5},{side,hind:false,x:x*.8,z:.415,phase:side==='L'?.25:.75}]
})

// A closed stroll with three places to sit. It leaves the first one facing
// the promenade, so no turn is ever made on the spot.
const route=new T.CatmullRomCurve3([
 [-1.51,-10.19],[-1.36,-9.83],[-1.36,-9.3],[-1.47,-8.75],[-1.5,-8.3],[-1.68,-7.99],[-1.96,-7.99],
 [-2.14,-8.3],[-2.15,-8.9],[-2.13,-9.5],[-2.13,-9.99],[-1.97,-10.31],[-1.72,-10.36]
].map(([x,z])=>V(x,0,z)),true,'centripetal')
route.arcLengthDivisions=900
const length=route.getLength()
const track=(s,out)=>route.getPointAt(T.MathUtils.euclideanModulo(s/length,1),out)
const stops=[[0,6.5],[length*.29,7],[length*.66,5.5]]

const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp
const ease=(a,b,t)=>T.MathUtils.smootherstep(t,a,b)

// Paws swing between holds measured along the route; between swings a hold is
// fixed in the world. Rear paws step under the body to sit. To rise they stay
// put while the front paws walk the body forward over them.
const TUCK=.405*K,RISE=1.75,LOWER=2.1,PACE=.3,RAMP=.55,SWING=.35
function schedule(){
 const spans=[]
 const held=feet.map(f=>f.hind?TUCK:0)
 let clock=0
 for(const pass of [0,1]){
  if(pass){clock=0;spans.length=0;feet.forEach((f,i)=>{held[i]-=length;f.start=held[i];f.swings=[]})}
  else feet.forEach(f=>{f.swings=[]})
  stops.forEach(([at,rest],i)=>{
   const next=i+1<stops.length?stops[i+1][0]:length
   const from=at+TUCK,run=next-from
   const strides=Math.round(run/(.92*K)),stride=run/strides
   const step=(i,a,b,to,lift)=>{feet[i].swings.push({a,b,from:held[i],to,lift});held[i]=to}
   const index=(side,hind)=>feet.findIndex(f=>f.side===side&&f.hind===hind)
   spans.push({kind:'sit',a:clock,b:clock+=rest,at})
   step(index('L',false),clock+RISE*.3,clock+RISE*.62,from,.1)
   step(index('R',false),clock+RISE*.68,clock+RISE*1.02,from+.425*stride,.11)
   spans.push({kind:'rise',a:clock,b:clock+=RISE,at})
   const walk={kind:'walk',a:clock,b:clock+=run/PACE+RAMP,at:from,run}
   spans.push(walk)
   const when=d=>{
    let a=walk.a,b=walk.b
    for(let k=0;k<30;k++){const t=(a+b)/2;if(covered(walk,t)<d)a=t;else b=t}
    return (a+b)/2
   }
   for(let n=0;n<strides;n++)feet.forEach((f,i)=>{
    const a=(n+f.phase)*stride,b=a+SWING*stride
    step(i,when(a),when(Math.min(b,run)),from+Math.min(run,b+(1-SWING)/2*stride),f.hind?.085:.11)
   })
   step(index('L',true),clock+LOWER*.1,clock+LOWER*.38,next+TUCK,.1)
   step(index('R',true),clock+LOWER*.4,clock+LOWER*.68,next+TUCK,.09)
   spans.push({kind:'lower',a:clock,b:clock+=LOWER,at:next})
  })
 }
 return {spans,duration:clock}
}
function covered({a,b,run},t){
 const u=clamp(t-a,0,b-a),left=b-a-u
 return u<RAMP?PACE*u*u/RAMP/2:left<RAMP?run-PACE*left*left/RAMP/2:PACE*(u-RAMP/2)
}
const {spans,duration}=schedule()

const here=V(-1.51,0,-10.19)
let present=false
export function clearOfTabby(x,z,from){return !present || clearance(x,z,from,here,.45)}

const coat=`
 float fuzz(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  #define H(o) fract(sin(dot(i+o,vec3(127.1,311.7,74.7)))*43758.5453)
  return mix(mix(mix(H(vec3(0,0,0)),H(vec3(1,0,0)),f.x),mix(H(vec3(0,1,0)),H(vec3(1,1,0)),f.x),f.y),
   mix(mix(H(vec3(0,0,1)),H(vec3(1,0,1)),f.x),mix(H(vec3(0,1,1)),H(vec3(1,1,1)),f.x),f.y),f.z);
 }
 vec3 fur(vec3 p){
  float n=fuzz(p*vec3(5.,5.,5.)),side=abs(p.x);
  float leg=1.-smoothstep(-.42,-.2,p.y),tail=1.-smoothstep(-.66,-.53,p.z);
  leg*=1.-tail;
  float flank=smoothstep(.1,1.,sin(p.z*37.+p.y*5.+fuzz(p*vec3(3.,9.,7.)+4.)*7.))*smoothstep(.22,.6,fuzz(p*vec3(6.,8.,5.)+9.))*smoothstep(-.28,-.02,p.y)*smoothstep(.02,.12,side);
  float spineLine=(1.-smoothstep(.025,.07,side))*smoothstep(.2,.28,p.y);
  float bands=smoothstep(.1,.8,sin(p.y*36.+side*5.+n*3.))*smoothstep(-.74,-.6,p.y);
  float rings=smoothstep(-.1,.7,sin(p.z*37.+n));
  float ruff=smoothstep(.36,.54,p.z+.25*p.y);
  float collar=smoothstep(.2,.85,sin(p.y*27.-side*6.+n*3.))*ruff*smoothstep(-.12,.08,p.y)*(.25+.75*smoothstep(.02,.13,side+(n-.5)*.09));
  float stripe=mix(mix(flank*.42,collar*.8,ruff),bands*.75,leg);
  stripe=max(mix(stripe,rings*.7,tail),spineLine*.45*(1.-tail));
  float pale=(1.-smoothstep(-.3,-.14,p.y))*(1.-smoothstep(.1,.2,side))*(1.-leg)*(1.-tail);
  pale=max(pale,ruff*(1.-smoothstep(.06,.19,side))*(1.-smoothstep(.2,.42,p.y))*.75);
  pale=max(pale,(1.-smoothstep(-.8,-.68,p.y))*.6);
  vec3 c=mix(vec3(.53,.295,.125),vec3(.70,.52,.34),pale);
  c=mix(c,vec3(.36,.115,.025),stripe*(1.-pale*.45));
  float hair=fuzz(p*vec3(95.,70.,28.))*.6+fuzz(p*vec3(190.,150.,60.))*.4;
  return c*(.8+.4*hair)*(.91+.18*n);
 }`

export function tabby(scene,eye){
 const cat=new T.Group()
 cat.name='Riverside tabby'
 const ears={value:new T.Vector2()}
 const bones={}
 for(const name in J){
  const bone=new T.Bone()
  bone.name=name
  bone.position.copy(J[name])
  cat.add(bones[name]=bone)
 }
 cat.scale.setScalar(K)
 const shade=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float strength;varying vec2 p;
   void main(){gl_FragColor=vec4(.04,.026,.012,strength*(1.-smoothstep(.04,.5,length(p))));}`,
  uniforms:{strength:{value:.6}}
 })
 const plane=new T.PlaneGeometry().rotateX(-Math.PI/2)
 const blot=(y)=>{
  const mesh=new T.Mesh(plane,shade.clone())
  mesh.position.y=y
  mesh.visible=false
  scene.add(mesh)
  return mesh
 }
 const under=blot(.0125),prints=feet.map((f,i)=>blot(.0135+i*.0002))
 present=false
 new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL('./tabby-walk.glb',import.meta.url).href).then(({scene:model})=>{
  model.updateMatrixWorld(true)
  const skins=[]
  model.traverse(o=>{if(o.isSkinnedMesh)skins.push(o)})
  for(const skin of skins){
   // Undo the vertex quantisation, then bind to axis-aligned joints.
   const source=skin.skeleton
   const rest=source.bones[0].matrixWorld.clone().multiply(source.boneInverses[0])
   const own=source.bones.map(b=>bones[b.name])
   const inverses=own.map(b=>new T.Matrix4().makeTranslation(J[b.name].clone().negate()).multiply(rest))
   const mesh=new T.SkinnedMesh(skin.geometry,skin.material)
   mesh.name=skin.name
   mesh.frustumCulled=false
   mesh.receiveShadow=true
   cat.add(mesh)
   mesh.bind(new T.Skeleton(own,inverses),new T.Matrix4())
   const m=mesh.material
   const face=!!m.map
   m.roughness=.87
   m.metalness=0
   m.emissive.setRGB(.085,.066,.048)
   m.customProgramCacheKey=()=>'tabby-walk'+face
   m.onBeforeCompile=s=>{
    s.uniforms.rest={value:rest}
    s.uniforms.ears=ears
    s.vertexShader=`uniform mat4 rest;uniform vec2 ears;varying vec3 pelt;\n`+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     pelt=(rest*vec4(position,1.)).xyz;
     ${face?`float ear=smoothstep(.71,.89,pelt.y)*smoothstep(.1,.22,abs(pelt.x));
     transformed.z-=ear*(pelt.x>0.?ears.x:ears.y)/length(rest[2].xyz);`:''}
    `)
    s.fragmentShader=`varying vec3 pelt;\n${coat}\n`+s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     ${face?`float nape=dot(pelt-vec3(0.,.472,.546),vec3(0.,.475,.88));
     diffuseColor.rgb=mix(fur(pelt),diffuseColor.rgb,smoothstep(.02,.15,nape));`:'diffuseColor.rgb=fur(pelt);'}
     diffuseColor.rgb*=.62+.38*smoothstep(-.9,-.1,pelt.y);
    `).replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     totalEmissiveRadiance*=diffuseColor.rgb*1.6;
    `)
   }
  }
  scene.add(cat)
  present=true
  under.visible=true
  for(const p of prints)p.visible=true
 }).catch(error=>console.error('Tabby unavailable',error))

 const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1)
 const qa=new T.Quaternion(),qb=new T.Quaternion()
 const a=V(),b=V(),c=V(),d=V(),pole=V(),world=V()
 const pitchUp=(bone,angle)=>bone.quaternion.setFromAxisAngle(X,-angle)
 // Hang one joint from another using their separation at rest.
 const hang=(name,parent)=>bones[name].position.copy(J[name]).sub(J[parent]).applyQuaternion(bones[parent].quaternion).add(bones[parent].position)
 const aim=(name,next,to)=>{
  a.copy(J[next]).sub(J[name]).normalize()
  b.copy(to).sub(bones[name].position).normalize()
  bones[name].quaternion.setFromUnitVectors(a,b)
 }
 // Two-bone reach with a bend limit just short of full extension.
 function reach(root,middle,end,target,bend,spread){
  const l1=J[middle].distanceTo(J[root]),l2=J[end].distanceTo(J[middle])
  const from=bones[root].position
  d.copy(target).sub(from)
  const span=d.length(),r=clamp(span,Math.abs(l1-l2)+.02,(l1+l2)*.996)
  d.normalize()
  const along=(l1*l1-l2*l2+r*r)/(2*r)
  pole.set(spread,0,bend).addScaledVector(d,-pole.dot(d)).normalize()
  bones[middle].position.copy(from).addScaledVector(d,along).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-along*along)))
  bones[end].position.copy(from).addScaledVector(d,r)
  aim(root,middle,bones[middle].position)
  aim(middle,end,bones[end].position)
 }

 let last,clock=0,rate=1,alert=0,startled=0,wary=false,yaw=0,nod=0
 return seconds=>{
  const dt=last===undefined?0:clamp(seconds-last,0,.1)
  last=seconds
  const span=spans.find(s=>clock<s.b)||spans[0]
  const u=(clock-span.a)/(span.b-span.a)
  // s is where the body stands on the route, sit runs from 0 (standing) to 1.
  let s=span.at,sit=1,moving=0
  if(span.kind==='rise'){s+=TUCK*ease(.08,1,u);sit=1-ease(0,.92,u)}
  if(span.kind==='lower')sit=ease(.08,1,u)
  if(span.kind==='walk'){
   s+=covered(span,clock);sit=0
   moving=ease(0,.7,clock-span.a)*ease(0,.7,span.b-clock)
  }
  track(s+.43*K,a);track(s-.36*K,b)
  const heading=Math.atan2(a.x-b.x,a.z-b.z)
  const fx=Math.sin(heading),fz=Math.cos(heading)
  cat.rotation.y=heading
  cat.position.set(a.x-fx*.43*K,.004-FLOOR*K,a.z-fz*.43*K)
  track(s,here)

  // Notice someone nearby. On foot, freeze for a moment before carrying on.
  const dx=eye.x-cat.position.x,dz=eye.z-cat.position.z
  const distance=Math.hypot(dx,dz)
  const local=Math.atan2(dx*fz-dz*fx,dx*fx+dz*fz)
  const near=1-T.MathUtils.smoothstep(distance,1.5,3.6)
  if(distance<1.75&&!wary){wary=true;startled=2.1}
  if(distance>2.5)wary=false
  startled=Math.max(0,startled-dt)
  track(s+.48,c)
  const ahead=Math.hypot(eye.x-c.x,eye.z-c.z)
  let wanted=1
  if(span.kind==='sit'){if(distance<1.25&&u>.8)wanted=0}
  else if(span.kind==='walk'&&(startled>0||ahead<.62||distance<.56))wanted=0
  const follow=k=>1-Math.exp(-dt*k)
  rate+=(wanted-rate)*follow(wanted?2.6:7)
  if(rate<.004&&!wanted)rate=0
  alert+=(near-alert)*follow(3.4)
  clock=(clock+dt*rate)%duration
  const wander=.34*Math.sin(seconds*.43)*Math.sin(seconds*.71+1)*(1-.6*moving)
  const limit=lerp(.85,1.12,sit)
  const visible=1-T.MathUtils.smoothstep(Math.abs(local),1.7,2.4)
  yaw+=(lerp(wander,clamp(local,-limit,limit),alert*visible)-yaw)*follow(4.2)
  const lift=Math.atan2(eye.y-.38,Math.max(.5,distance))
  nod+=(lerp(.04*Math.sin(seconds*.9)-.05*moving,clamp(lift,-.1,.55),alert*visible)-nod)*follow(4)

  // Spine: the withers settle just behind the front paws while the haunches sink.
  const breath=Math.sin(seconds*2.1)
  const gait=moving*rate,beat=Math.PI*2*(s-span.at)/(.92*K)
  pitchUp(bones.pelvis,1.22*sit)
  pitchUp(bones.spine,1.01*sit+.012*breath*sit)
  pitchUp(bones.chest,.34*sit+.018*gait*Math.sin(2*beat))
  bones.pelvis.quaternion.premultiply(qa.setFromAxisAngle(Z,.045*moving*Math.sin(beat)))
  bones.chest.quaternion.premultiply(qa.setFromAxisAngle(Z,-.035*moving*Math.sin(beat+1.3)))
  bones.chest.scale.set(1+.009*breath,1-.08*sit,1-.24*sit)
  const withers=c.set(0,lerp(.06,-.046,sit)-.035*moving+.009*moving*Math.cos(2*beat),lerp(.43,.182,sit))
  a.set(0,.06,.43).sub(J.chest).applyQuaternion(bones.chest.quaternion)
  bones.chest.position.copy(withers).sub(a)
  a.copy(J.chest).sub(J.spine).applyQuaternion(bones.spine.quaternion)
  bones.spine.position.copy(bones.chest.position).sub(a)
  a.copy(J.spine).sub(J.pelvis).applyQuaternion(bones.pelvis.quaternion)
  bones.pelvis.position.copy(bones.spine.position).sub(a)
  hang('neck','chest')
  pitchUp(bones.neck,.4*sit-.16*moving+.35*nod)
  bones.neck.quaternion.premultiply(qa.setFromAxisAngle(Y,yaw*.42))
  hang('head','neck')
  bones.head.position.z+=.07*sit
  pitchUp(bones.head,nod-.03*moving)
  bones.head.quaternion.premultiply(qa.setFromAxisAngle(Y,yaw)).multiply(qb.setFromAxisAngle(Z,.1*Math.sin(seconds*.37)*alert))

  // Paws. Everything above the hold is solved from the planted contact.
  feet.forEach((foot,i)=>{
   let hold=foot.start,swing=0,high=0
   for(const step of foot.swings){
    if(clock<step.a)break
    const t=clamp((clock-step.a)/(step.b-step.a),0,1)
    hold=lerp(step.from,step.to,t*t*(3-2*t))
    swing=t<1?Math.sin(Math.PI*t):0
    high=step.lift*swing
   }
   track(hold+foot.z*K,world)
   track(hold+foot.z*K+.03,a);track(hold+foot.z*K-.03,b)
   const turn=Math.atan2(a.x-b.x,a.z-b.z)
   world.x+=Math.cos(turn)*foot.x*K;world.z-=Math.sin(turn)*foot.x*K
   const print=prints[i]
   print.position.x=world.x+Math.sin(turn)*.015;print.position.z=world.z+Math.cos(turn)*.015
   print.scale.setScalar(.125+.35*high)
   print.material.uniforms.strength.value=.62*(1-.75*swing)
   const wx=(world.x-cat.position.x)/K,wz=(world.z-cat.position.z)/K
   const target=V(wx*fz-wz*fx,J[(foot.hind?'toe':'paw')+foot.side].y+high,wx*fx+wz*fz)
   const offset=target.z-foot.z
   if(foot.hind){
    const toe=bones['toe'+foot.side],hock='mets'+foot.side
    hang('thigh'+foot.side,'pelvis')
    // The long foot tips onto its heel to sit and rolls off the toes in stride.
    const away=.36+1.06*sit+(1-sit)*clamp(offset*.75,-.42,.3)+.25*swing*(1-sit)
    const size=J[hock].distanceTo(J['toe'+foot.side])
    const heel=V(target.x,target.y+size*Math.cos(away),target.z-size*Math.sin(away))
    const hip=bones['thigh'+foot.side].position
    // Lift the heel when a trailing limb would otherwise overextend.
    const limit=.685,gap=heel.distanceTo(hip)
    if(gap>limit)heel.lerp(hip,(gap-limit)/gap),heel.sub(target).setLength(size).add(target)
    reach('thigh'+foot.side,'shin'+foot.side,hock,heel,1,Math.sign(foot.x)*.3*sit)
    toe.position.copy(target)
    aim(hock,'toe'+foot.side,target)
    pitchUp(toe,-.7*swing)
    toe.quaternion.premultiply(qa.setFromAxisAngle(Y,turn-heading))
   }else{
    const paw=bones['paw'+foot.side]
    const shoulder=hang('upper'+foot.side,'chest')
    shoulder.z+=clamp(offset,-.45,.45)*.36*(1-sit)
    shoulder.y-=.02*Math.abs(offset)
    const gap=target.distanceTo(shoulder),limit=.724
    let roll=.75*swing
    if(gap>limit){roll+=Math.min(.8,(gap-limit)*5);target.lerp(shoulder,(gap-limit)/gap)}
    reach('upper'+foot.side,'fore'+foot.side,'paw'+foot.side,target,-1,0)
    pitchUp(paw,-roll)
    paw.quaternion.premultiply(qa.setFromAxisAngle(Y,turn-heading))
   }
  })

  // The tail trails in a low hook, then settles around the left haunch.
  hang('t0','pelvis')
  const names=['t0','t1','t2','t3','t4']
  const flick=Math.pow(Math.max(0,Math.sin(seconds*1.13)),8)*(.4+.6*alert)
  names.forEach((name,i)=>{
   const tip=J[names[i+1]]||tailTip
   const size=tip.distanceTo(J[name])
   const atRest=Math.atan2(tip.y-J[name].y,J[name].z-tip.z)
   const at=bones[name].position
   const sway=(.07+.05*i)*Math.sin(seconds*1.9-i*.62)*(1-sit)
   const curl=-[.12,.72,1.35,1.95,2.4][i]*ease(.1,1,sit)-flick*sit*Math.max(0,i-2)*.4*Math.sin(seconds*6)
   let rise=lerp([-.5,-.62,-.28,.35,.8][i]+.12*alert*i,-1.25,ease(0,.6,sit))
   const floor=FLOOR+.062-.006*i
   rise=Math.max(rise,Math.asin(clamp((floor-at.y)/size,-1,1)))
   if(i>2)rise+=flick*sit*.35
   bones[name].quaternion.setFromAxisAngle(Y,curl+sway).multiply(qa.setFromAxisAngle(X,rise-atRest))
   if(i<4)bones[names[i+1]].position.copy(tip).sub(J[name]).applyQuaternion(bones[name].quaternion).add(at)
  })

  const twitch=k=>.1*Math.pow(Math.max(0,Math.cos(seconds*2.27+k)),44)
  ears.value.set(twitch(.4),twitch(-.5))
  under.position.x=cat.position.x-fx*.02*(1-sit);under.position.z=cat.position.z-fz*.02*(1-sit)
  under.rotation.y=heading
  under.scale.set(lerp(.24,.36,sit),1,lerp(.5,.42,sit))
  under.material.uniforms.strength.value=lerp(.36,.66,sit)
  if(present)cat.updateMatrixWorld(true)
 }
}
