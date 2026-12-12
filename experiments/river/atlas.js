import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {carCount} from './shuttle.js'
import * as T from 'three'
import {porcelain} from './porcelain.js'

// A single miniature of the river district, on the apron between the
// tabby's circuit and the next lamp. Dimensions are in metres.
const x=-2.27,z=-11.19,radius=.54,tau=2*Math.PI
export function clearOfAtlas(px,pz){
 return Math.hypot(px-x,pz-z)>radius+.29
}

function pedestal(root,polished){
 const pearl=0xfffcf2,titanium=0x625c56,ink=0x998261,silver=0xf3d59c
 const profile=[
  [0,.003,titanium],[.308,.003,titanium],[.313,.009,titanium],[.313,.042,titanium],
  [.304,.047,ink],[.302,.058,ink],[.315,.06,pearl],[.321,.069,pearl],
  [.319,.082,pearl],[.3,.097,pearl],[.255,.12,pearl],[.205,.16,pearl],
  [.17,.214,pearl],[.13,.291,pearl],[.115,.414,pearl],[.128,.508,pearl],
  [.177,.587,pearl],[.217,.645,pearl],[.273,.694,pearl],[.353,.737,pearl],
  [.43,.764,pearl],[.492,.779,pearl],[.518,.789,pearl],[.528,.8,silver],
  [.528,.81,silver],[.516,.814,pearl],[.516,.829,pearl],[.536,.832,pearl],
  [radius,.843,pearl],[radius,.859,pearl],[.531,.868,pearl],[.505,.871,silver],
  [.49,.864,silver],[.478,.863,silver],[.476,.854,ink],[0,.81,pearl]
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


const vertexShader=`
 varying vec3 p,n,eye;
 void main(){
  p=position;
  n=normalMatrix*normal;
  vec4 q=modelViewMatrix*vec4(position,1.);
  eye=-q.xyz;
  gl_Position=projectionMatrix*q;
 }`

// The light source is a shallow pool. Expanding waves modulate the reflected
// skylight, fading the fine caustics when they fall below a pixel.
function basin(uniforms){
 const water=new T.Mesh(new T.CircleGeometry(.479,96),new T.ShaderMaterial({
  uniforms,vertexShader,
  fragmentShader:`varying vec3 p,eye;uniform float clock;
   void main(){
    vec2 q=p.xy;
    float r=length(q);
    float t=clock*1.45;
    vec2 crossWave=sin(q*vec2(43.,39.)+sin(q.yx*25.+t)+t*.7);
    float chop=crossWave.x*crossWave.y+.26*sin(dot(q,vec2(92.,38.))-t);
    float phase=124.*r-2.6*t+sin(r*32.-1.5*t)+chop*(.32+2.*r);
    float wake=1.-smoothstep(.04,.47,r);
    float wave=sin(phase)+.54*sin(phase*.63+.9*t);
    float light=dot(q/max(.003,r),vec2(.83,-.54))*wave;
    float glitter=pow(max(0.,.72*cos(phase)+.33*sin(phase*2.2+t+chop)),6.);
    float sun=pow(max(.0,.5+.5*cos(phase+3.*chop)),12.);
    vec3 jade=mix(vec3(.74,.85,.79),vec3(.53,.65,.6),smoothstep(.11,.53,r));
    float detail=1.-smoothstep(.004,.017,fwidth(r));
    float rim=smoothstep(.424,.478,r);
    vec3 color=jade+detail*(.067*light*wake+.32*glitter+.055*chop+.13*sun)+.23*q.y-.12*rim;
    color+=.29*exp(-18.*r)+.37*smoothstep(.464,.478,r);
    gl_FragColor=vec4(color,1.);
   }`
 }))
 water.rotation.x=-Math.PI/2
 water.position.y=.855
 return water
}

// Translucent shells and terraces share one draw. The broad faces pick
// up river colours, while only the bevels and rims catch the bright sky.
function miniature(uniforms){
 const pts=[],tints=[],edges=[],inks=[]
 const frost=[.86,.94,.89,.29],edge=[1,.985,.89,.81],reed=[.51,.63,.37,.88]
 const gold=[1,.853,.56,.84],pool=[.63,.82,.75,.35]
 function wall(a,b,c,d,color){
  pts.push(...a,...b,...c,...a,...c,...d)
  for(let k=0;k<6;k++)tints.push(...color)
 }
 function line(a,b,color=edge){
  edges.push(...a,...b)
  inks.push(...color,...color)
 }
 function ring(point,r,h,count,color){
  for(let j=0;j<count;j++)line(point(j,r,h),point(j+1,r,h),color)
 }
 // The underside of the floating garden catches a second, thinner rim.
 const shelf=(i,r,h)=>[r*Math.cos(i*tau/112),h,r*Math.sin(i*tau/112)]
 for(let j=0;j<112;j++){
  const a=shelf(j,.547,1.106),b=shelf(j+1,.547,1.106)
  wall(a,b,shelf(j+1,.547,1.072),shelf(j,.547,1.072),frost)
  pts.push(...a,...b,0,1.106,0)
  tints.push(...pool,...pool,...pool)
 }
 ring(shelf,.547,1.106,112,edge)
 ring(shelf,.547,1.072,112,gold)
 ring(shelf,.53,1.103,112,frost)
 // Ribbon of water and its two banks.
 const bank=(x,s)=>[x,1.109,.17+.046*Math.sin(x*9)+s*(.05+.018*Math.cos(x*12))]
 for(let j=0;j<48;j++){
  const x=j/52-.48,b=x+1/52
  for(const s of [-1,1])line(bank(x,s),bank(b,s),edge)
  wall(bank(x,-1),bank(x,1),bank(b,1),bank(b,-1),pool)
 }
 // The curved gallery is open to the sky; spars are recessed behind its lip.
 const hoop=(i,r,d)=>[-.04+r*Math.cos(i*tau/128),1.38+r*Math.sin(i*tau/128),-.114+d]
 for(const d of [-.044,.044])for(const r of [.224,.272])ring(hoop,r,d,128,d>0?edge:frost)
 ring(hoop,.265,.045,128,gold)
 for(let i=0;i<128;i++){
  for(const r of [.224,.272])wall(hoop(i,r,-.044),hoop(i,r,.044),hoop(i+1,r,.044),hoop(i+1,r,-.044),frost)
  wall(hoop(i,.224,.044),hoop(i,.272,.044),hoop(i+1,.272,.044),hoop(i+1,.224,.044),[.92,.9,.8,.59])
  if(i%4===0)line(hoop(i,.224,-.044),hoop(i,.224,.044),edge)
 }
 function tower(cx,cz,r,levels,step,sides){
  const corner=(i,r,h)=>[cx+r*Math.cos(i*tau/sides+Math.PI/4),1.107+h,cz+r*Math.sin(i*tau/sides+Math.PI/4)]
  for(let i=0;i<sides;i++){
   wall(corner(i,r,0),corner(i+1,r,0),corner(i+1,r,levels*step),corner(i,r,levels*step),frost)
   if(i%4===0||sides===4)line(corner(i,r,0),corner(i,r,levels*step),edge)
  }
  for(let k=1;k<=levels;k++){
   const lip=r+(k%3===0?.014:.008),h=k*step
   for(let i=0;i<sides;i++){
    wall(corner(i,lip,h),corner(i+1,lip,h),corner(i+1,lip,h-.007),corner(i,lip,h-.007),edge)
    wall(corner(i,lip,h),corner(i+1,lip,h),corner(i+1,r,h),corner(i,r,h),frost)
   }
   ring(corner,lip,h,sides,k%3?edge:gold)
  }
 }
 tower(-.39,-.035,.067,8,.035,24)
 tower(-.287,-.11,.092,4,.035,4)
 tower(.179,-.12,.07,4,.033,4)
 tower(.306,-.178,.064,13,.034,24)
 tower(.406,-.045,.044,7,.03,20)
 tower(.018,-.32,.057,3,.034,4)
 // Miniature trees with irregular faceted crowns and trunks.
 for(let j=-6;j<=6;j++){
  const x=j*.061,z=.312+.04*Math.cos(j*.76),h=1.159+.007*Math.sin(j*5),r=.021+.005*Math.cos(j*1.5)
  line([x,1.107,z],[x,h,z],gold)
  const leaf=(i,v)=>{
   const angle=i*tau/9,reach=r*Math.cos(v)*(1+.1*Math.sin(i*3+j))
   return [x+reach*Math.cos(angle),h+r*1.13*Math.sin(v),z+reach*Math.sin(angle)]
  }
  for(let i=0;i<9;i++)for(let k=-2;k<2;k++){
   const v=k*.78,w=v+.78
   wall(leaf(i,v),leaf(i+1,v),leaf(i+1,w),leaf(i,w),k>0?[.72,.78,.52,.86]:reed)
  }
 }
 for(const dz of [.062,.081])line([-.516,1.176,dz],[.516,1.176,dz],gold)
 for(let i=-3;i<=3;i++)line([i*.14,1.108,.071],[i*.14,1.176,.071],edge)
 const walls=new T.BufferGeometry()
 walls.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 walls.setAttribute('tint',new T.Float32BufferAttribute(tints,4))
 walls.computeVertexNormals()
 const solid=new T.Mesh(walls,new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  vertexShader:'attribute vec4 tint; varying vec4 shade;'+vertexShader.replace('p=position;', 'p=position; shade=tint;'),
  fragmentShader:`varying vec3 p,n,eye;varying vec4 shade;uniform float clock;
   void main(){
    vec3 N=normalize(n),V=normalize(eye);
    float rim=pow(1.-abs(dot(N,V)),3.);
    float sky=dot(N,vec3(.41,.83,.38));
    float glint=pow(max(0.,cos(13.*p.x+5.*p.z-clock*.72)),18.);
    float a=shade.a;
    vec3 rgb=shade.rgb*(.91+.15*sky)+.24*rim+.12*glint;
    gl_FragColor=vec4(rgb,min(1.,a+.42*rim+.1*glint));
   }`
 }))
 const wire=new T.BufferGeometry()
 wire.setAttribute('position',new T.Float32BufferAttribute(edges,3))
 wire.setAttribute('color',new T.Float32BufferAttribute(inks,4))
 const strokes=new T.LineSegments(wire,new T.ShaderMaterial({
  transparent:true,depthWrite:false,vertexColors:true,
  vertexShader:`varying vec4 ink;void main(){ink=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec4 ink;void main(){gl_FragColor=ink;}`
 }))
 solid.renderOrder=2
 strokes.renderOrder=3
 return [solid,strokes]
}

function railway(uniforms){
 const geometry=new RoundedBoxGeometry(.031,.017,.019,1,.005)
 const train=new T.InstancedMesh(geometry,new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:`uniform float train;varying vec3 point;varying float x;
   void main(){
    point=position;
    vec4 p=instanceMatrix*vec4(position,1.);
    p.x+=train; x=p.x;
    gl_Position=projectionMatrix*modelViewMatrix*p;
   }`,
  fragmentShader:`varying vec3 point;varying float x;
   void main(){
    float line=1.-smoothstep(.001,.003,abs(point.y+.003));
    vec3 pearl=mix(vec3(1.,.95,.8),vec3(.56,.43,.27),smoothstep(-.002,.001,point.y));
    gl_FragColor=vec4(mix(pearl,vec3(.22,.63,1.),line),1.-smoothstep(.48,.52,abs(x)));
   }`
 }),carCount)
 for(let i=0;i<carCount;i++)train.setMatrixAt(i,new T.Matrix4().makeTranslation(i*.034,1.185,.071))
 train.renderOrder=4
 return train
}

export function riverAtlas(scene,polished){
 const root=new T.Group()
 root.name='River atlas'
 root.position.set(x,0,z)
 root.rotation.y=1.04
 scene.add(root)
 pedestal(root,polished)
 const uniforms={clock:{value:0},train:{value:0}}
 const display=new T.Group()
 display.add(...miniature(uniforms),railway(uniforms))
 root.add(basin(uniforms),display)
 return (elapsed,shuttleZ,reduced,eye)=>{
  display.visible=Math.hypot(eye.x-x,eye.z-z)<30
  uniforms.clock.value=reduced?0:elapsed
  uniforms.train.value=reduced?-.085:(shuttleZ+38)*.0056
 }
}
