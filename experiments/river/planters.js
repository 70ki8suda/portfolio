import * as T from 'three'

// The three pots share a recessed foot, lip and turned inner wall. The
// clay body has a throwing line; the two glazes settle into vertical flutes.
function vessel(style){
 const section=[
  [0,.008,.3],[.191,.008,.33],[.198,.004,.42],[.212,.004,.51],
  [.217,.012,.67],[.217,.035,.54],[.221,.041,.43],[.232,.047,.66],
  [.247,.06,.7],[.257,.08,.77],[.266,.11,.89],[.29,.28,1],
  [.303,.398,.97],[.305,.411,.79],[.307,.417,.61],[.309,.422,.83],
  [.319,.426,.9],[.325,.433,1],[.327,.45,1],[.325,.464,1.06],
  [.319,.47,1.13],[.299,.471,1.1],[.29,.467,1],[.286,.458,.77],
  [.284,.437,.51],[.275,.395,.25],[0,.394,.2]
 ]
 const segments=style===1?80:160
 const g=new T.LatheGeometry(section.map(([x,y])=>new T.Vector2(x,y)),segments)
 const {position,uv}=g.attributes,colors=[]
 for(let i=0;i<position.count;i++){
  const [r,y,tone]=section[i%section.length]
  const a=uv.getX(i)*Math.PI*2
  const flute=style===1?0:Math.cos(a*32)*T.MathUtils.smoothstep(y,.05,.1)*(1-T.MathUtils.smoothstep(y,.395,.418))
  const radius=r+flute*.0028
  position.setXYZ(i,radius*Math.sin(a),y,radius*Math.cos(a))
  uv.setY(i,y)
  const value=tone*(1+.061*flute)
  colors.push(value,value,value)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 return g
}

function ceramic(style,grain){
 const clay=style===1
 const m=new T.MeshStandardMaterial({color:[0x507974,0xb86543,0xdccdb2][style],
  vertexColors:true,roughness:[.27,.81,.46][style],bumpMap:grain,bumpScale:clay?.0016:.0005})
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 wheel=vBumpMapUv;
   float fleck=texture2D(bumpMap,wheel).r-.122;
   float wash=texture2D(bumpMap,wheel*vec2(.26,.29)).r-.122;
   float chalk=texture2D(bumpMap,wheel*vec2(.86,.73)).r;
   float salt=1.-smoothstep(.08,.16,vUv.y+.24*wash);
   float line=sin(vUv.y*590.+wash*3.)*(1.-smoothstep(.001,.005,fwidth(vUv.y)));
   diffuseColor.rgb*=clamp(.91+fleck*.92+wash*1.08+.032*line,.56,1.42);
   diffuseColor.rgb+=vec3(.24,.20,.15)*smoothstep(.12,.25,chalk)*(.12+.78*salt);
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor+fleck+wash*.66,.19,.94);
  `)
 }
 m.defines={USE_UV:''}
 return m
}

// One indexed mesh per planting mix. Each folded ribbon has a lit margin,
// a midrib and a shaded root. The outer leaves curl down over the lip.
function rosette(style){
 let seed=731+style*241
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const xyz=[],rgb=[],tri=[],uv=[]
 const tones=[[0x254837,0x598256,0x839a57],[0x304b25,0x6b8c36,0x9cab48],[0x2a5436,0x56845a,0x86a76b]][style]
 function leaf(x,y,z,a,len,width,rise,arc,twist,tone){
  const root=xyz.length/3,c=Math.cos(a),s=Math.sin(a),color=new T.Color(tone)
  for(let j=0;j<=10;j++){
   const t=j/10,mid=Math.sin(Math.PI*t),r=len*t
   // Rounded, scalloped and narrow leaves for the three shop fronts.
   const shape=style===0?1.32*mid**.46*(.62+.84*t):style===1?mid**.66*(1+.10*Math.sin(27*t+a)):.8*mid**.86
   const h=y+rise*t+arc*mid,span=width*(.012+shape)
   for(const side of [-1,0,1]){
    const u=side*span+twist*mid*.036+.013*Math.sin(t*5)*t
    const v=h+span*(Math.abs(side)*(.39+.12*Math.sin(8*t+a))+side*twist*t)
    uv.push(side*.5+.5,t)
    xyz.push(x+r*c-u*s,v,z+r*s+u*c)
    const light=(.47+.58*t)*(.72+.31*T.MathUtils.smoothstep(.01,.23,v))*(side===0?1.16:.97)
    rgb.push(color.r*light,color.g*light,color.b*light)
   }
   if(j)for(let k=0;k<2;k++){
    const i=root+3*j+k
    tri.push(i-3,i-2,i,i,i-2,i+1)
   }
  }
 }
 for(let i=0;i<13;i++){
  const a=i*2.4,r=i===0?0:i<5?.102:.216
  const x=r*Math.cos(a),z=r*Math.sin(a)
  for(let j=0;j<10;j++){
   const dir=a+j*2.4+rand()*.55
   const spills=i>=5&&Math.cos(dir-a)>.51
   const length=spills?.176+.048*rand():.054+.106*rand()
   const rise=spills?-.09*rand():.135+.16*rand()-.31*r
   leaf(x,0,z,dir,length,.013+rand()*.026,rise,spills?.088+.044*rand():.047+.03*rand(),
    rand()*1.7-.85,tones[(i+(j%3===0?1:0))%3])
  }
 }
 for(let i=0;i<27;i++){
  const a=i*2.4,r=.17*rand()
  leaf(r*Math.cos(a),0,r*Math.sin(a),a,.08+.16*rand(),.006+.006*rand(),.24+rand()*.22,.063,rand()-.5,tones[1+i%2])
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(tri)
 g.computeVertexNormals()
 return g
}

export function planters(put,shapes,decor,positions,grain){
 // Share the existing mineral scan, but project it at the scale of a pot.
 const grit=grain.clone()
 grit.repeat.set(2.2,2.9)
 grit.needsUpdate=true
 const foliage=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.62})
 foliage.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   float vein=abs(vUv.x-.5);
   float aa=max(.001,fwidth(vUv.x));
   float rib=1.-smoothstep(.004,.015+aa,vein);
   float edge=smoothstep(.38,.49,vein);
   float branch=sin(81.*vUv.y-28.*vein)*(1.-smoothstep(.01,.06,fwidth(vUv.y)));
   if(!gl_FrontFacing)diffuseColor.rgb*=vec3(1.45,1.32,1.14);
   diffuseColor.rgb*=.92+(.75*rib+.23*edge+.112*branch)/(1.+aa*7.);
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   totalEmissiveRadiance+=diffuseColor.rgb*vec3(.17,.23,.09);
  `)
 }
 const earth=new T.MeshStandardMaterial({color:0x332319,roughness:1,bumpMap:grit,bumpScale:.008})
 shapes.compost=new T.CylinderGeometry(.282,.28,.034,56)
 decor.compost=earth
 for(let style=0;style<3;style++){
  shapes['ceramic'+style]=vessel(style)
  decor['ceramic'+style]=ceramic(style,grit)
  shapes['herb'+style]=rosette(style)
  const leaves=foliage.clone()
  leaves.defines={USE_UV:''}
  leaves.onBeforeCompile=foliage.onBeforeCompile
  decor['herb'+style]=leaves
 }
 for(const [i,z] of positions.entries()){
  const style=i%3,x=6.38,h=.41+.07*style,turn=i*2.4
  put(0xffffff,x,0,z,1,h/.415,1,0,'ceramic'+style,turn)
  put(0xffffff,x,h-.017,z,1,1,1,0,'compost')
  put(0xffffff,x,h-.007,z,1,1,1,0,'herb'+style,turn)
  for(let j=0;j<11;j++){
   const a=j*2.4+turn,r=.032+.18*Math.sqrt(j/11)
   const size=.28+.19*Math.sin(j*7.23+i)**2+.07*(1-r/.22)
   const width=.65+.14*Math.sin(a)
   put(0xffffff,x+r*Math.cos(a),h-.008,z+r*Math.sin(a),width,size,width,.20*Math.cos(a),'bloom'+(style===2&&j%3===0?1:0),a)
  }
 }
}
