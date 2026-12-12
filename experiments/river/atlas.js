import * as T from 'three'
import {porcelain} from './porcelain.js'

// A single miniature of the river district, on the apron between the
// tabby's circuit and the next lamp. Dimensions are in metres.
const x=-2.27,z=-11.19,radius=.54,tau=2*Math.PI
export function clearOfAtlas(px,pz){
 return Math.hypot(px-x,pz-z)>radius+.29
}

function pedestal(root,polished){
 const pearl=0xfffcf2,titanium=0x625c56,ink=0x0c242d,silver=0xd0c3aa
 const profile=[
  [0,.003,titanium],[.308,.003,titanium],[.313,.009,titanium],[.313,.042,titanium],
  [.304,.047,ink],[.302,.058,ink],[.315,.06,pearl],[.321,.069,pearl],
  [.319,.082,pearl],[.3,.097,pearl],[.255,.12,pearl],[.205,.16,pearl],
  [.17,.214,pearl],[.13,.291,pearl],[.115,.414,pearl],[.128,.508,pearl],
  [.177,.587,pearl],[.217,.645,pearl],[.273,.694,pearl],[.353,.737,pearl],
  [.43,.764,pearl],[.492,.779,pearl],[.518,.789,pearl],[.528,.8,silver],
  [.528,.81,silver],[.516,.814,ink],[.516,.829,ink],[.536,.832,pearl],
  [radius,.843,pearl],[radius,.859,pearl],[.531,.868,pearl],[.489,.871,pearl],
  [.483,.869,silver],[.478,.863,silver],[.476,.854,ink],[0,.854,ink]
 ]
 const shape=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),80)
 const colors=[]
 for(let j=0;j<shape.attributes.position.count;j++)
  new T.Color(profile[j%profile.length][2]).toArray(colors,colors.length)
 shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const finish=porcelain()
 polished.push(finish)
 const stand=new T.Mesh(shape,finish)
 stand.castShadow=stand.receiveShadow=true
 root.add(stand)
 const contact=new T.Mesh(new T.PlaneGeometry(1.34,1.34),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;void main(){float r=length(p);gl_FragColor=vec4(.05,.045,.032,.52*(1.-smoothstep(.21,.285,r))+.38*(1.-smoothstep(.18,.49,r)));}'
 }))
 contact.rotation.x=-Math.PI/2
 contact.position.y=.007
 root.add(contact)
}

// Trace the model in one line buffer. The fourth channel identifies the
// projected train line, which follows the actual shuttle, even in reflections.
function drawing(){
 const positions=[],inks=[]
 const mint=[.41,1,.85,0],ice=[.72,1,1,0],blue=[.16,.8,1,0],gold=[1,.7,.29,0]
 function line(a,b,color=mint){
  positions.push(...a,...b)
  inks.push(...color,...color)
 }
 function arc(point,count,color,start=0,end=tau){
  let a=point(start)
  for(let j=1;j<=count;j++){
   const b=point(start+(end-start)*j/count)
   line(a,b,color)
   a=b
  }
 }
 function circle(r,y,color,a=0,b=tau){
  arc(t=>[r*Math.cos(t),y,r*Math.sin(t)],112,color,a,b)
 }
 // Glass aperture and fine radial engraving under the floating model.
 for(const r of [.051,.118,.201,.414,.462])circle(r,.86,r>.4?ice:blue)
 circle(.519,.82,ice)
 for(let j=0;j<120;j++){
  const t=j*tau/120
  const tick=r=>[r*Math.cos(t),.86,r*Math.sin(t)]
  line(tick(j%5?.439:.421),tick(.452),j%10?mint:gold)
 }
 circle(.558,1.112,mint)
 circle(.584,1.113,blue,.15,3.7)
 circle(.584,1.113,gold,3.78,4.95)
 circle(.584,1.113,ice,5.03,6.19)
 // Meandering channel, with level curves wrapping the banks.
 for(let k=-9;k<=9;k++){
  const dz=k*.037+.106
  const width=Math.sqrt(.53**2-dz**2)
  arc(u=>[u,1.115+.0018*Math.abs(k),dz+.031*Math.sin(9*u+k*.09)+.013*Math.cos(17*u)],56,
   Math.abs(k)===3?ice:Math.abs(k)<3?blue:mint,-width,width)
 }
 // The high line crosses the water in front of the ring.
 for(const depth of [.068,.089])line([-.51,1.195,depth],[.51,1.195,depth],gold)
 for(let i=-3;i<=3;i++)line([i*.14,1.119,.078],[i*.14,1.195,.078],ice)
 for(const dy of [0,.009,.018])line([-.51,1.203+dy,.085],[.51,1.203+dy,.085],[1,.82,.4,1])
 // A low arcade on this bank.
 for(let i=-6;i<=6;i++){
  const a=i*.055,b=.296+.04*Math.cos(i*.55)
  line([a,1.128,b],[a,1.175,b],ice)
  line([a,1.175,b],[a,1.175,b+.069],ice)
  if(i<6)line([a,1.175,b],[a+.055,1.175,.296+.04*Math.cos((i+1)*.55)],mint)
 }
 return {line,arc,geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('ink',new T.Float32BufferAttribute(inks,4))
  return g
 }}
}

// The glass is dark enough to read under a low sun. Draw the inscription
// once, in the same plane as the radial graduations, with no screen overlay.
function aperture(){
 const c=document.createElement('canvas')
 c.width=c.height=768
 const g=c.getContext('2d')
 g.translate(384,384)
 const wash=g.createRadialGradient(0,0,4,0,0,384)
 for(const [r,color] of [[0,'#efffff'],[.055,'#74fff9'],[.21,'#146681'],[.52,'#103138'],[1,'#061c21']])
  wash.addColorStop(r,color)
 g.fillStyle=wash
 g.fillRect(-384,-384,768,768)
 g.textAlign='center'
 g.fillStyle='#fff2cd'
 g.font='500 40px sans-serif'
 g.fillText('水 庭 区',0,235)
 g.fillStyle='#9cf4ec'
 g.font='24px monospace'
 g.fillText('R I V E R   G A R D E N S',0,273)
 const texture=new T.CanvasTexture(c)
 texture.colorSpace=T.SRGBColorSpace
 texture.anisotropy=8
 const screen=new T.Mesh(new T.CircleGeometry(.476,80),new T.MeshBasicMaterial({map:texture,toneMapped:false}))
 screen.rotation.x=-Math.PI/2
 screen.position.y=.856
 return screen
}

function projector(uniforms){
 const beam=new T.Mesh(new T.CylinderGeometry(.484,.131,.256,80,1,true),new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  blending:T.AdditiveBlending,
  vertexShader:`varying vec2 st;
   void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st;uniform float clock;
   void main(){
    float stripe=pow(.5+.5*cos(st.x*150.79645+clock*.6),14.);
    float fade=(1.-st.y)*(1.-st.y);
    gl_FragColor=vec4(.28,.94,1.,(.085+.32*stripe)*fade);
   }`
 }))
 beam.position.y=.984
 return beam
}

// Soft optical points for the rail cars, willow crowns and rising light.
function lights(uniforms){
 const points=[],modes=[]
 function dot(x,y,z,mode){
  points.push(x,y,z)
  modes.push(mode)
 }
 for(let i=0;i<3;i++)dot((i-1)*.034,1.21,.08,0)
 for(let i=0;i<140;i++){
  const t=i*2.4,r=.115*Math.sqrt((i+.5)/140)
  dot(r*Math.sin(t),i*.618%1,r*Math.cos(t),1)
 }
 for(let j=-5;j<=5;j++){
  for(let i=0;i<17;i++){
   const t=i*2.4,r=.026*Math.sqrt(i/17)
   dot(j*.069+r*Math.cos(t),1.156+.019*Math.sin(i*4+j),.253+.03*Math.cos(j*.76)+r*Math.sin(t),2)
  }
 }
 const data=new T.BufferGeometry()
 data.setAttribute('position',new T.Float32BufferAttribute(points,3))
 data.setAttribute('mode',new T.Float32BufferAttribute(modes,1))
 const sparks=new T.Points(data,new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:`uniform float train,clock,height;attribute float mode;varying float kind,brightness;
   void main(){
    vec3 p=position;
    kind=mode;
    brightness=1.;
    float size=.024;
    if(mode<.5){
     p.x+=train;
     brightness=1.-smoothstep(.47,.52,abs(p.x));
     size=.074;
    }else if(mode<1.5){
     float phase=fract(p.y+.32*clock);
     p.xz*=1.+2.7*phase;
     p.y=.862+.245*phase;
     brightness=.85*sin(3.14159*phase);
     size=.01;
    }
    vec4 eye=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp(size*height*projectionMatrix[1][1]/max(.01,-2.*eye.z),1.,72.);
   }`,
  fragmentShader:`varying float kind,brightness;
   void main(){
    float r=length(gl_PointCoord-.5)*2.;
    vec3 hue=kind<.5?vec3(1.,.48,.04):kind<1.5?vec3(.48,1.,1.):vec3(.26,1.,.71);
    gl_FragColor=vec4(mix(hue,vec3(1.),1.-smoothstep(.0,.32,r)),brightness*(1.-smoothstep(.13,1.,r)));
   }`
 }))
 const target=new T.Vector2()
 sparks.onBeforeRender=renderer=>{
  uniforms.height.value=renderer.getDrawingBufferSize(target).y
 }
 sparks.renderOrder=5
 return sparks
}

export function riverAtlas(scene,polished){
 const root=new T.Group()
 root.name='River atlas'
 root.position.set(x,0,z)
 root.rotation.y=1.04
 scene.add(root)
 pedestal(root,polished)
 const clock={value:0},train={value:0}
 const {line,arc,geometry}=drawing()
 const faces=[]
 function wall(a,b,c,d){
  faces.push(...a,...b,...c,...c,...d,...a)
 }
 const pearl=[.82,1,.97,0],jade=[.24,.98,.8,0],sky=[.28,.83,1,0]
 // Annular gallery. Both rims, the inner soffit and the ribs have depth.
 const hoop=(a,r,d)=>[-.04+r*Math.cos(a),1.39+r*Math.sin(a),-.117+d]
 for(const d of [-.05,.05])for(const r of [.223,.272])
  arc(t=>hoop(t,r,d),96,d>0?pearl:sky)
 for(let i=0;i<96;i++){
  const a=i*tau/96,b=(i+1)*tau/96
  for(const r of [.223,.272])wall(hoop(a,r,-.05),hoop(a,r,.05),hoop(b,r,.05),hoop(b,r,-.05))
  wall(hoop(a,.223,.05),hoop(b,.223,.05),hoop(b,.272,.05),hoop(a,.272,.05))
  line(hoop(a,.223,.05),hoop(a,.272,.05),i%4?sky:pearl)
  if(i%4===0)line(hoop(a,.272,-.05),hoop(a,.272,.05),pearl)
 }
 function tower(cx,cz,r,levels,step,segments){
  const corner=(i,k,overhang=0)=>{
   const a=i*tau/segments+Math.PI/4
   return [cx+(r+overhang)*Math.cos(a),1.13+k*step,cz+(r+overhang)*Math.sin(a)]
  }
  for(let i=0;i<segments;i++){
   wall(corner(i,0),corner(i+1,0),corner(i+1,levels),corner(i,levels))
   if(i%3===0||segments===4)line(corner(i,0),corner(i,levels),sky)
   for(let k=1;k<=levels;k++){
    const out=k%3===0?.012:.003
    line(corner(i,k,out),corner(i+1,k,out),k%3?jade:pearl)
   }
  }
 }
 tower(-.388,-.035,.076,9,.035,24)
 tower(-.29,-.11,.099,5,.034,4)
 tower(.201,-.127,.096,7,.034,4)
 tower(.331,-.19,.069,14,.033,24)
 tower(.406,-.044,.044,8,.028,20)
 tower(.018,-.321,.057,4,.032,4)
 const walls=new T.BufferGeometry()
 walls.setAttribute('position',new T.Float32BufferAttribute(faces,3))
 const uniforms={clock,train,height:{value:1}}
 const solid=new T.Mesh(walls,new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  vertexShader:`varying vec3 p;
   void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec3 p;uniform float clock;
   void main(){
    float band=sin(p.y*620.-clock*2.)*(1.-smoothstep(.002,.009,fwidth(p.y)));
    float shade=smoothstep(-.45,.44,p.z);
    gl_FragColor=vec4(mix(vec3(.02,.17,.24),vec3(.03,.55,.6),shade)+band*.075,.45);
   }`
 }))
 const strokes=new T.LineSegments(geometry(),new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:`attribute vec4 ink; varying vec4 trace; varying vec3 p;
   void main(){p=position;trace=ink;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec4 trace;varying vec3 p;uniform float clock,train;
   void main(){
    float crest=1.-smoothstep(.0,.042,abs(p.y-(1.08+mod(clock*.17,.9))));
    float current=.5+.5*sin(p.x*16.+p.z*5.+clock*1.9);
    float a=.68+.14*current+.18*crest;
    if(trace.w>.5){
     float dx=p.x-train;
     a=(1.-smoothstep(.048,.052,abs(dx)))*smoothstep(.001,.003,abs(mod(dx,.034)-.017));
    }
    gl_FragColor=vec4(mix(trace.rgb,vec3(1.),crest*.65),a);
   }`
 }))
 solid.renderOrder=3
 strokes.renderOrder=4
 const display=new T.Group()
 const disc=new T.Mesh(new T.CircleGeometry(.555,88),new T.MeshBasicMaterial({
  transparent:true,opacity:.56,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,color:0x073646,toneMapped:false
 }))
 disc.rotation.x=-Math.PI/2
 disc.position.y=1.111
 disc.renderOrder=2
 display.add(disc,projector(uniforms),solid,strokes,lights(uniforms))
 root.add(aperture(),display)
 return (elapsed,shuttleZ,reduced,eye)=>{
  const distance=Math.hypot(eye.x-x,eye.z-z)
  display.visible=distance<30
  clock.value=reduced?0:elapsed
  train.value=reduced?0:(shuttleZ+38)*.00355
 }
}
