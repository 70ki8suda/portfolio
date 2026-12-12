import {textures} from './assets.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// The source scan bridges both sleeves with a single sheet. Remove every
// triangle crossing the centre, then tuck its cut edges under the new arms.
// Keep the original UVs and portrait coordinates on the untouched surfaces.
export function clasp(body,hands){
 const g=body.geometry,p=g.attributes.position,faces=g.index.array
 const kept=[]
 for(let i=0;i<faces.length;i+=3){
  const a=faces[i],b=faces[i+1],c=faces[i+2]
  const left=p.getX(a)<0
  if((p.getX(b)<0)===left&&(p.getX(c)<0)===left)kept.push(a,b,c)
 }
 g.setIndex(kept)
 const fade=T.MathUtils.smoothstep
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const side=x<0?-1:1
  const inset=(1-fade(Math.abs(x),.032,.097))*fade(y,-.52,-.1)*(1-fade(y,.32,.53))
  p.setX(i,side*(.087+Math.abs(x)+inset*(.093-Math.abs(x))))
  p.setZ(i,z*(1-.91*inset))
 }
 g.computeBoundingBox()
 g.computeBoundingSphere()

 const parts=[]
 function add(shape,color){
  const part=shape.index?shape.toNonIndexed():shape
  const c=new T.Color(color),rgb=[]
  for(let i=0;i<part.attributes.position.count;i++)rgb.push(c.r,c.g,c.b)
  part.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  parts.push(part)
 }
 for(const side of [-1,1]){
  const jacket=side<0?0x303337:0xa36923
  const rib=side<0?0x20242a:0x906022
  // Blender voxel union and smoothing, kept separate across the two palms.
  const skin=side<0?0xc08c70:0xd09d80
  const hand=hands.getObjectByName(side<0?'Left':'Right')
  const palm=hand.geometry.clone().applyMatrix4(hand.matrixWorld)
  palm.setAttribute('uv',new T.BufferAttribute(new Float32Array(palm.attributes.position.count*2),2))
  add(palm,skin)
  // Elliptical sections run from the shoulder seam over the elbow to the cuff.
  const sections=[
   [.177,.64,-.008,0,0],[.147,.614,-.009,.049,.054],
   [.124,.593,-.012,.068,.079],[.117,.566,-.015,.079,.089],
   [.114,.517,-.018,.085,.094],[.098,.432,-.032,.075,.087],
   [.103,.343,-.042,.067,.078],[.104,.275,-.035,.065,.074],
   [.1,.261,-.029,.071,.076],[.099,.245,-.025,.063,.071],
   [.098,.226,-.016,.069,.078],[.094,.195,-.006,.063,.072],
   [.083,.146,.016,.059,.069],[.067,.08,.042,.056,.06],
   [.061,.055,.052,.058,.065],[.058,.038,.058,.051,.059],
   [.056,.031,.06,.046,.052],[.055,.018,.062,.045,.051],
   [.051,-.009,.066,.045,.051],[.05,-.012,.066,.041,.047],
   [.05,-.01,.066,0,0]
  ]
  const n=32,pts=[],idx=[]
  for(const [cx,y,cz,rx,rz] of sections){
   const base=pts.length/3
   for(let j=0;j<n;j++){
    const a=j/n*Math.PI*2
    const taper=.96-.17*fade(y,.04,.32)-.085*fade(y,.5,.596)
    const fold=rx*(.039*Math.sin(a*6+y*13)+.021*Math.cos(a*11-y*18))
    pts.push(side*(cx+.018*fade(y,.1,.4)+.012*fade(y,.51,.61))+(rx*taper+fold)*Math.cos(a),y+fold,cz+(rz*taper+fold)*Math.sin(a))
    const u=base+j,v=base+(j+1)%n
    if(base>n)idx.push(u-n,v-n,u)
    if(base&&rx>0)idx.push(v-n,v,u)
   }
  }
  const sleeve=new T.BufferGeometry()
  sleeve.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  sleeve.setIndex(idx)
  sleeve.computeVertexNormals()
  sleeve.setAttribute('uv',new T.BufferAttribute(new Float32Array(pts.length/3*2),2))
  add(sleeve,jacket)
  const colors=parts.at(-1).attributes.color,cuff=new T.Color(rib)
  for(let i=15*n*6;i<colors.count;i++)colors.setXYZ(i,cuff.r,cuff.g,cuff.b)

 }
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.86})
 const geometry=mergeGeometries(parts)
 // Soften the light under the cuffs and where the palms touch.
 const {position,color}=geometry.attributes
 for(let i=0;i<position.count;i++){
  const y=position.getY(i),x=Math.abs(position.getX(i))
  if(y>=-.012)continue
  const light=(.72+.28*fade(-y,.012,.035))*(.82+.18*fade(x,0,.019))
  color.setXYZ(i,color.getX(i)*light,color.getY(i)*light,color.getZ(i)*light)
 }
 const arms=new T.Mesh(geometry,material)
 arms.castShadow=arms.receiveShadow=true
 return arms
}

const cloth=textures.load(new URL('./cloth.webp',import.meta.url).href)
cloth.colorSpace=T.SRGBColorSpace
cloth.anisotropy=4

// Both meshes share the same rest space and clock. A glance travels from one
// partner to the other. Their outer feet stay planted, and the shared grip has
// just one path, regardless of which side of x=0 a fingertip belongs to.
export function couplePose(mesh,time){
 const m=mesh.material
 const arms=!m.map
 m.customProgramCacheKey=()=>arms?'clasp':'companions'
 m.onBeforeCompile=s=>{
  s.uniforms.elapsed=time
  s.uniforms.fabric={value:cloth}
  s.vertexShader=`
   varying vec3 rest;
   varying float forward;
   uniform float elapsed;
   mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  `+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   rest=position;
   forward=normal.z;
   float side=sign(position.x);
   float right=step(0.,side);
   float y=position.y;
   float t=elapsed-.54*right;
   float share=smoothstep(-.42,.4,cos((t-6.6)*.53));
   float breath=sin(t*1.61+side);
   float shift=sin(.83*t+side*1.3);
   float upper=smoothstep(-.58,.42,y);
   float head=smoothstep(.55,.667,y);
   float free=${arms?'smoothstep(.04,.5,y)':'1.'};
   float centre=side*.337;
   // One relaxed knee and one leading foot; stagger the shoulders in depth.
   float stride=smoothstep(.024,.101,abs(position.x-centre))*
    sign(position.x-centre)*(1.-smoothstep(-.8,-.31,y));
   vec3 q=position;
   q.z+=stride*.113;
   q.x+=stride*.044;
   q.x+=.03*shift*smoothstep(-.84,-.18,y)*(1.-upper);
   float torso=side*(.29+.14*share)+.035*shift;
   float yaw=side*.17+upper*(torso-side*.17);
   q.xz=turn(yaw)*vec2(q.x-centre,q.z)+vec2(centre,0.);
   vec2 offset=vec2(-side*(.035+.02*share)+.02*shift,side*.025+.005*breath);
   q.xz+=offset*upper;
   q.y+=.004*breath*upper-.092*right*smoothstep(-.89,.48,y);
   vec3 joint=vec3(centre+offset.x,.66+.004*breath-.092*right,offset.y);
   float look=head*(side*(.84*share-.17)+.066*sin(1.13*t));
   float nod=head*(.028*sin(1.82*t)+-side*.23*share+.024*shift);
   float tilt=head*side*(.012+.026*share);
   q.xz=joint.xz+turn(look)*(q.xz-joint.xz);
   q.yz=joint.yz+turn(nod)*(q.yz-joint.yz);
   q.xy=joint.xy+turn(tilt)*(q.xy-joint.xy);
   vec3 clasp=position+vec3(.016*sin(elapsed*.9),-.031+.012*sin(elapsed*1.48),.08+.03*sin(elapsed*1.2));
   transformed=mix(clasp,q,free);
   vec3 turned=normal;
   turned.xz=turn((yaw+look)*free)*turned.xz;
   turned.yz=turn(nod)*turned.yz;
   turned.xy=turn(tilt)*turned.xy;
   vNormal=normalize(normalMatrix*turned);
  `)
  s.fragmentShader=`
   varying vec3 rest;
   varying float forward;
   uniform sampler2D fabric;
  `+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 uvCloth=.5+(rest.xy-vec2(0.,.354))/1.39;
   vec3 pigment=texture2D(fabric,uvCloth).rgb;
   float front=smoothstep(.02,.6,forward);
   float clothMask=smoothstep(-.285,-.16,rest.y)*(1.-smoothstep(.66,.718,rest.y));
   // Feather away the neutral studio background at the edges of both figures.
   float matchColor=smoothstep(.022,.105,length(pigment-vec3(.186)));
   float blend=front*matchColor*clothMask;
   ${arms?`
   blend*=smoothstep(.004,.028,rest.y);
   `:`
   blend*=smoothstep(-.018,.047,rest.z);
   // Leather uppers, a recessed seam, and the outsole against the pavement.
   float shoe=1.-smoothstep(-.949,-.937,rest.y);
   float seam=1.-smoothstep(.001,.005,abs(rest.y+.976));
   vec3 sole=rest.x<0.?vec3(.34,.31,.26):vec3(.047,.031,.024);
   vec3 boot=mix(sole,diffuseColor.rgb,smoothstep(-.981,-.974,rest.y));
   diffuseColor.rgb=mix(diffuseColor.rgb,boot*(1.-seam*.48),shoe);
   `}
   diffuseColor.rgb=mix(diffuseColor.rgb,pigment*.82,blend*.95);
  `)
 }
}
