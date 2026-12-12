import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// The source scan bridges both sleeves with a single sheet. Remove every
// triangle crossing the centre, then tuck its cut edges under the new arms.
// Keep the original UVs and portrait coordinates on the untouched surfaces.
export function clasp(body){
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
 function oval(x,y,z,w,h,d,angle,color){
  add(new T.SphereGeometry(1,16,12).scale(w,h,d).rotateZ(angle).translate(x,y,z),color)
 }
 for(const side of [-1,1]){
  const jacket=side<0?0x303337:0xa36923
  const rib=side<0?0x20242a:0x906022
  const skin=side<0?0xc08c70:0xd09d80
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
  const n=24,pts=[],idx=[]
  for(const [cx,y,cz,rx,rz] of sections){
   const base=pts.length/3
   for(let j=0;j<n;j++){
    const a=j/n*Math.PI*2
    const fold=rx*(.031*Math.sin(a*6+y*13)+.016*Math.cos(a*11-y*18))
    pts.push(side*cx+(rx+fold)*Math.cos(a),y+fold,cz+(rz+fold)*Math.sin(a))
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
  for(let i=16*n*6;i<colors.count;i++)colors.setXYZ(i,cuff.r,cuff.g,cuff.b)

  // Palms meet on a diagonal. Thumbs lie across the near and far sides,
  // while the four fingers on each hand curl around the opposite palm.
  const palmZ=.066-side*.008
  oval(side*.041,-.022,palmZ,.028,.062,.034,-side*.31,skin)
  oval(side*.023,-.076,palmZ,.027,.055,.046,-side*.21,skin)
  for(let j=0;j<4;j++){
   const z=.066-side*(.033-.022*j)
   const y=-.117+.005*Math.abs(j-1)
   const r=.011-.0005*j
   const curve=new T.CatmullRomCurve3([
    [side*.024,y+.043,z+side*.012],[side*.032,y+.019,z],
    [side*.025,y+.005,z],
    [side*.011,y-.008,z],[-side*.01,y-.012,z],[-side*.034,y+.004,z]
   ].map(v=>new T.Vector3(...v)))
   add(new T.TubeGeometry(curve,12,r,9,false),skin)
   oval(-side*.034,y+.004,z,r,r,r,0,skin)
  }
  oval(side*.021,-.072,palmZ-side*.032,.016,.034,.016,-side*.75,skin)
  oval(-side*.001,-.086,palmZ-side*.035,.012,.023,.012,-side*1.23,skin)
  oval(-side*.01,-.089,palmZ-side*.045,.007,.009,.002,-side*1.23,side<0?0xca9781:0xd7a38e)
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
