import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Work in metres, local +X toward the backrest and Z along the seat.
// Bake the joinery into shared meshes, one instanced draw per finish.
function assembly(){
 const parts=new Map()
 function add(finish,shape,x=0,y=0,z=0,tilt=0){
  const g=shape.index ? shape.toNonIndexed() : shape
  g.rotateZ(tilt).translate(x,y,z)
  if(!parts.has(finish))parts.set(finish,[])
  parts.get(finish).push(g)
 }
 function box(finish,w,h,d,r,...pose){
  add(finish,new RoundedBoxGeometry(w,h,d,2,r),...pose)
 }
 function install(name,shapes,put,poses){
  for(const [finish,geometries] of parts){
   const key=name+'-'+finish
   shapes[key]=mergeGeometries(geometries)
   for(const [x,z,yaw=0] of poses)put(0xffffff,x,0,z,1,1,1,0,key,yaw)
  }
 }
 return {add,box,install}
}

function profile(path,thickness,bevel){
 return new T.ExtrudeGeometry(path,{
  depth:thickness-2*bevel,curveSegments:10,bevelSegments:3,
  bevelSize:bevel,bevelThickness:bevel
 }).translate(0,0,bevel-thickness/2)
}

export function furniture(put,shapes,stone,chairPoses){
 lounge(put,shapes)
 chairs(put,shapes,chairPoses)
 const textile=cloth()
 const surface=(color,roughness,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness})
 const finishes={
  moss:textile(0x88a28e),
  clay:textile(0xbd663c),
  linen:textile(0xf7d9a0),
  felt:surface(0x4e6b60,.84),
  porcelain:surface(0xe3e3da,.29,.24),
  bronze:surface(0xb7935d,.29,.72),
  teak:surface(0x764626,.7)
 }
 finishes.porcelain.roughnessMap=stone
 finishes.porcelain.roughness=.63
 finishes.teak.onBeforeCompile=s=>{
  s.uniforms.grain={value:stone}
  s.vertexShader='varying vec3 timber;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   timber=position;
  `)
  s.fragmentShader='uniform sampler2D grain; varying vec3 timber;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 uv=vec2(timber.z*.24,(timber.x+timber.y)*4.);
   float grainTone=texture2D(grain,uv).r;
   diffuseColor.rgb*=.58+2.8*grainTone;
  `)
 }
 return finishes
}

// A stuffed panel is fullest at the middle and pinched at its welt. Shape
// the broad faces too, so the light falls away towards the stitched edges.
function cushion(width,height,length,loft,phase){
 const radius=Math.min(.064,height*.33)
 const panel=new T.BoxGeometry(width,height,length,16,8,20)
 const {position,uv,normal}=panel.attributes
 const p=new T.Vector3(),q=new T.Vector3()
 const inset=new T.Vector3(width/2-radius,height/2-radius,length/2-radius)
 const min=inset.clone().negate()
 const colors=[]
 for(let i=0;i<position.count;i++){
  p.fromBufferAttribute(position,i)
  const x=p.x*2/width,y=p.y*2/height,z=p.z*2/length
  const rim=Math.max(Math.abs(x),Math.abs(z))
  q.copy(p).clamp(min,inset)
  p.sub(q).setLength(radius).add(q)
  const crease=Math.exp(-((1-rim)*8))*Math.sin(phase+14*x+19*z+3*y)
  const bulk=loft*(1-z*z)*(1-x*x)
  p.y+=y*(bulk+loft*.035*crease)
  const gather=.008*(1-y*y)-.003*Math.exp(-120*(y-.25)**2)
  p.x+=x*(gather+.002*crease)
  p.z+=z*(gather+.002*crease)
  position.setXYZ(i,p.x,p.y,p.z)
  const shade=(.76+.21*y-.14*(rim**8))*(1-.24*Math.exp(-115*(y-.25)**2))
  colors.push(shade,shade,shade)
  uv.setXY(i,uv.getX(i)*(normal.getX(i)!==0?length:width)*5,uv.getY(i)*5*(normal.getY(i)!==0?length:height))
 }
 panel.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 panel.computeVertexNormals()
 return panel
}

function cloth(){
 // Interlaced warp and weft with small differences in thread thickness.
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=256
 const ctx=canvas.getContext('2d')
 const pixels=ctx.createImageData(256,256)
 let seed=825
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  seed=seed*16807%2147483647
  const strand=((x>>2)+(y>>2))%2 ? x : y
  const value=190+27*Math.sin((strand+.35)*Math.PI/2)+38*seed/2147483647
  pixels.data.set([value,value,value,255],(256*y+x)*4)
 }
 ctx.putImageData(pixels,0,0)
 const map=new T.CanvasTexture(canvas)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.anisotropy=4
 map.colorSpace=T.SRGBColorSpace
 return color=>new T.MeshStandardMaterial({
  color,map,vertexColors:true,bumpMap:map,bumpScale:.0012,roughness:.91
 })
}

function lounge(put,shapes){
 const {box,add,install}=assembly()
 box('teak',.782,.098,1.943,.022,0,.188,0)
 box('felt',.774,.078,1.922,.03,0,.249,0)
 box('felt',.111,.553,1.94,.042,.328,.51,0,-.112)
 for(const end of [-1,1]){
  for(const side of [-1,1]){
   add('porcelain',new T.CylinderGeometry(.038,.021,.184,12),side*.306,.093,end*.844,side*.143)
   add('bronze',new T.CylinderGeometry(.024,.023,.03,12),side*.317,.016,end*.844,side*.143)
  }
  box('felt',.791,.427,.126,.059,-.014,.424,end*.916)
  box('teak',.772,.036,.117,.017,-.022,.645,end*.916)
 }
 for(let i=-1;i<=1;i++){
  add('moss',cushion(.658,.152,.557,.016,i),-.075,.36,i*.567,-.035)
  add('moss',cushion(.5,.157,.556,.041,i+1),.178,.647,i*.569,1.4+i*.02)
 }
 for(const dir of [-1,1]){
  const pillow=cushion(.375,.127,.355,.058,dir).rotateY(.19*dir).rotateX(dir*.47)
  add(dir===1?'linen':'clay',pillow,-.056,.602,.666*dir,1.24)
 }
 install('sofa',shapes,put,[[9.12,-11.01,-Math.PI/2],[9.12,-16.99,Math.PI/2]])
}

// A bentwood back wraps around each chair and meets its two rear posts.
function chairs(put,shapes,poses){
 const {box,add,install}=assembly()
 const arc=new T.Shape()
 arc.absarc(-.109,0,.373,-.78,.78,false)
 arc.absarc(-.109,0,.342,.78,-.78,true)
 arc.closePath()
 add('teak',profile(arc,.244,.005).rotateX(Math.PI/2),0,.798,0,-.087)
 for(const leg of [-1,1])for(const side of [-1,1]){
  const rear=side===1
  add('teak',new T.CylinderGeometry(.019,.015,rear ? .755 : .44,9),
      side*(rear ? .199 : .153),rear ? .376 : .22,leg*.139,rear ? -.134 : -.092)
 }
 add('teak',new T.CylinderGeometry(.241,.221,.051,32),0,.421,0)
 box('felt',.412,.064,.422,.032,-.016,.471,0)
 install('chair',shapes,put,poses)
}
