import * as T from 'three'

// Sweep continuous rings along each leader. UV height follows the centreline
// in metres so a bend doesn't restart the bark or stretch it across the fork.
export function boughs(){
 const xyz=[],uv=[],indices=[],colors=[],seams=[]
 function limb(points,diameter,trunk=false){
  const nodes=points.map(p=>new T.Vector3(...p))
  const seed=nodes[0].z*7+nodes.at(-1).x*11
  const sides=trunk?24:diameter>.09?10:6
  const steps=trunk?24:points.length===3?9:3
  if(nodes.length===2){
   const mid=nodes[0].clone().lerp(nodes[1],.47)
   mid.x+=diameter*.68*Math.sin(seed)
   mid.z+=diameter*.87*Math.cos(seed)
   nodes.splice(1,0,mid)
  }
  // Sink the branch collar into its parent at a fork.
  if(!trunk)nodes[0].addScaledVector(nodes[0].clone().sub(nodes[1]).normalize(),diameter*.53)
  const path=new T.CatmullRomCurve3(nodes)
  const axis=new T.Vector3(0,0,1),cross=new T.Vector3()
  const last=new T.Vector3()
  let distance=0
  for(let j=0;j<=steps;j++){
   const t=j/steps,p=path.getPoint(t),v=path.getTangent(t)
   if(j===0 && Math.abs(v.z)>.9)axis.set(1,0,0)
   axis.addScaledVector(v,-axis.dot(v)).normalize()
   cross.crossVectors(v,axis)
   if(j)distance+=p.distanceTo(last)
   last.copy(p)
   const flare=Math.exp(-t*(trunk?11:14))
   const taper=1-(trunk?.57:points.length===3?.48:.69)*t
   const root=trunk?.59:.12
   const u0=seed*.19
   const brightness=(trunk?.96:.83)+.1*Math.sin(seed)-.34*flare
   const a=xyz.length/3
   seams.push([a,a+sides])
   for(let i=0;i<=sides;i++){
    const theta=i/sides*2*Math.PI
    const ridge=Math.sin(5*theta+seed+t*2)+.48*Math.sin(8*theta-t*4)
    const r=diameter*.5*(taper+root*flare)*(1+ridge*(.044+.14*flare))
    const q=p.clone().addScaledVector(axis,r*Math.cos(theta)).addScaledVector(cross,r*Math.sin(theta))
    xyz.push(q.x,q.y,q.z)
    uv.push(u0+i/sides,(distance/1.42)+seed*.31)
    const light=brightness+.056*ridge
    colors.push(light,light,light)
    if(j&&i){
     const b=a+i,c=b-sides-1
     indices.push(c-1,c,b,b,b-1,c-1)
    }
   }
  }
  const tip=xyz.length/3-sides-1
  for(let i=1;i<sides-1;i++)indices.push(tip,tip+i,tip+i+1)
 }
 function geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const n=g.attributes.normal
  const a=new T.Vector3(),b=new T.Vector3()
  for(const [i,j] of seams){
   a.fromBufferAttribute(n,i).add(b.fromBufferAttribute(n,j)).normalize()
   for(const k of [i,j])n.setXYZ(k,a.x,a.y,a.z)
  }
  return g
 }
 return {limb,geometry}
}
