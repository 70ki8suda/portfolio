import * as T from 'three'

// Fixed sprays radiate from branch tips. Vertices at the bottom and inside
// of a crown receive less skylight than those on the exposed surface.
function canopy(rand,width,rise,base,flare){
 const xyz=[],uv=[],rgb=[],indices=[]
 for(let i=0;i<18;i++){
  const a=i*2.4+rand()*.44
  const level=(i+rand())/18
  const envelope=Math.pow(Math.sin(Math.PI*(level*.82+.15)),.52)*(1-level*flare)
  const r=width*(.48+.38*rand())*envelope
  const x=r*Math.cos(a),z=r*Math.sin(a),y=base+level*rise
  for(let j=0;j<4;j++){
   const az=a+j*1.57+rand()*.57
   const h=(.26+rand()*.16)*rise
   const w=h*(.78+.7*rand())
   const lean=(rand()-.18)*.89
   const offset=xyz.length/3
   const light=(.36+level*.48+rand()*.16)
   for(const [s,t] of [[0,0],[1,0],[0,1],[1,1]]){
    const u=(s-.5)*w,l=h*t
    xyz.push(x+u*Math.sin(az)+l*lean*Math.cos(az),y+l,z-u*Math.cos(az)+l*lean*Math.sin(az))
    uv.push(.506+s*.488,.506+t*.488)
    const v=light*(t ? .89 : .22)
    rgb.push(v*.89,v,v*1.02)
   }
   indices.push(offset,offset+1,offset+2,offset+2,offset+1,offset+3)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}

// Spilling plants on the parapets follow the facade rather than facing the viewer.
export function balconyGarden(put,shapes){
 let state=362
 const rand=()=> (state=state*16807%2147483647)/2147483647
 shapes.canopyBed=canopy(rand,.39,.69,.01,.21)
 shapes.canopyTrail=canopy(rand,.2,.71,.005,.63)
 return (x,y,z,angle=0)=>{
  const c=Math.cos(angle),s=Math.sin(angle)
  const width=1.18+rand()*.86
  const tone=rand()<.53?0xabba53:0x608043
  put(0xbdb19d,x,y-.13,z,width,.29,.42,0,'box',angle)
  put(tone,x,y,z,width*1.23,.61+rand()*.69,1.09,0,'canopyBed',angle)
  const count=Math.floor(rand()*5)
  for(let i=0;i<count;i++){
   const u=(rand()-.5)*width*.79
   put(tone,x+c*u+s*.24,y+.12,z-s*u+c*.24,.68+rand(),.32+rand()*1.27,.71,
       Math.PI+.22*(rand()-.5),'canopyTrail',angle)
  }
 }
}

export function groveBuilder(put,shapes){
 // Keep the planting independent of shop layouts and house variations.
 let state=1761
 const rand=()=> (state=state*16807%2147483647)/2147483647
 const forms=[[.34,.46,.35,.23],[.19,.65,.19,.64],[.39,.36,.49,.06],[.26,.59,.26,.25]]
 forms.forEach((form,i)=>{shapes['canopy'+i]=canopy(rand,...form)})
 return (x,y,z,height)=>{
  const kind=height>7 && rand()<.39?1:Math.floor(rand()*4)
  const h=height*(.74+.57*rand()),w=h*(.74+rand()*.53)
  const tone=[0x92a854,0x668f75,0xb5b257,0x829947][kind]
  const angle=rand()*6.28,diameter=.04*h
  put(tone,x,y,z,w,h,w,.05*rand(),'canopy'+kind,angle)
  put(0x67513a,x,y+h*.37,z,diameter,h*.74,diameter,0,'twig')
  for(let j=0;j<4;j++){
   const a=angle+2.4*j
   const reach=.65*w*forms[kind][0], rise=.19*h
   put(0x67513a,x+.5*reach*Math.cos(a),y+h*(forms[kind][2]+j*.053),z+.5*reach*Math.sin(a),
       diameter*.48,Math.hypot(rise,reach),diameter*.48,-Math.atan2(reach,rise),'twig',-a)
  }
  put(0x414f2e,x,y+.024,z,w*.38,.16,w*.34,0,'rock',angle)
 }
}

export function crownMaterial(map,color,small){
 const m=new T.MeshBasicMaterial({map,color,vertexColors:true,alphaTest:small ? .32 : .71,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   // Remove the pale matte around the atlas and keep the forest in shade.
   if(diffuseColor.r>.72*diffuse.r && diffuseColor.b>.54*diffuse.b) discard;
   diffuseColor.rgb=mix(vec3(.036,.061,.042),diffuse*vec3(1.28,1.12,1.38),diffuseColor.g/diffuse.g);
  `)
 }
 return m
}
