import * as T from 'three'

// Dimensions in metres. The atlas is a source of artwork, not a scale drawing.
export const lpSize=.315
export const jackets=[[176,21,249,91],[262,21,333,91],[349,21,422,91]]
export const monitors=[[15,105,94,241],[488,105,565,241]]

// Use the fourteen elevations as a UV library. Coordinates in each bay are
// 576 × 288, top down. Depth runs from the backboard towards the pavement.
// Build indexed solids directly in world space so a walk past the whole
// arcade still costs a single opaque draw per pass.
export function stockRoom(index,center,width,base){
 const contacts=[],receivers=[]
 const positions=[],colors=[],uv=[],indices=[]
 const unit=width/576
 const left=index%2*576,top=Math.floor(index/2)*288
 const rgb=new T.Color()
 const walnut=0x805438, dark=0x3d2b22, brass=0xc5995d, iron=0x585453
 const depth=.438/unit
 // Negative U selects the cabinet sheet. Normalize each material by
 // its mean exposure, keeping the shop's own lighting and palette.
 const timber=[0,1,5.6], plaster=[1,1,1.43], bronze=[0,0,2.05]
 function vertex(x,y,d,u,v,key,color,finish){
  positions.push(10.684-unit*d,base+unit*(288-y),center+unit*(x-288))
  if(finish){
   const [col,row,gain]=finish
   uv.push(-(.5*col+.014+.47*u),.5*row+.014+.47*(1-v))
   key*=gain
  }else if(color===undefined)uv.push((left+u)/1152,1-(top+v)/2016)
  else uv.push(-2,0)
  rgb.set(color??0xffffff)
  const falloff=.62+.38*Math.min(1,x/42,(576-x)/42,y/25,(300-y)/38)
  const k=falloff*key
  colors.push(k*rgb.r,k*rgb.g*.93,k*rgb.b*.83)
  return positions.length/3-1
 }
 function quad(a,b,c,d){indices.push(a,b,c,a,c,d)}
 // Front, two cheeks, lid and underside. The back faces the wall.
 function block(x,y,r,b,front,back=1,source=[x,y,r,b],side=walnut,light=1,receiveShadow=false){
  const [l,t,h,j]=Array.isArray(source)?source:[0,0,0,0]
  const color=Array.isArray(source)?undefined:source
  const face=(a,c,e,f,tint,key)=>{
   const tile=(front===2 && tint===undefined && (index===1||index===9))
   const finish=tile?[1,0,1]:tint===walnut||tint===dark||tint===0x58341f?timber:
    tint===brass||tint===iron?bronze:tint===0xd1b28a?plaster:null
   const corner=(p,textureU,textureV)=>{
    if(tile)return vertex(...p,textureU,textureV,key,0xffffff,finish)
    if(!finish)return vertex(...p,textureU,textureV,key,tint)
    const [px,py,pd]=p
    return vertex(...p,(px+pd)/660,(py+pd*.44)/324,key,tint,finish)
   }
   const i=corner(a,l,t)
   corner(c,l,j);corner(e,h,j);corner(f,h,t)
   quad(i,i+1,i+2,i+3)
  }
  if(front>12 && b-y>12)contacts.push([x,r,y,b,back,front])
  const a=[x,y,front],c=[x,b,front],e=[r,b,front],f=[r,y,front]
  const g=[x,y,back],k=[x,b,back],m=[r,b,back],n=[r,y,back]
  face(a,c,e,f,color,light)
  face(g,k,c,a,side,.55);face(f,e,m,n,side,.34)
  if(receiveShadow){
   const start=positions.length/3,cols=Math.ceil((r-x)/12)
   for(let j=0;j<=6;j++)for(let i=0;i<=cols;i++){
    const z=back+(front-back)*j/6
    const u=x+(r-x)*i/cols
    const id=vertex(u,y,z,u/576,(y+z*.45)/324,.37+.69*j/6,side,side===iron?bronze:timber)
    receivers.push([id,u,y,z])
    if(i && j)quad(id-cols-2,id-1,id,id-cols-1)
   }
  }else face(g,a,f,n,side,1.12)
  face(c,k,m,e,side,.22)
 }
 // Each section is [height from top, fraction of radius]. Wrap the
 // front elevation around the rim, with a quieter return into the shelf.
 const jar=[[0,.83],[.1,1],[.92,1],[1,.82]]
 const bowl=[[0,1],[.12,1],[.72,.8],[1,.48]]
 const bottle=[[0,.28],[.26,.29],[.39,.87],[.46,1],[.97,1],[1,.85]]
 const vase=[[0,.52],[.11,.44],[.35,.94],[.56,1],[.96,.69],[1,.59]]
 const pot=[[0,.78],[.18,.98],[.55,1],[.93,.74],[1,.6]]
 const disc=[[0,1],[1,1]]
 function turn(x,y,r,b,d,profile=jar,source=[x,y,r,b]){
  const [l,t,h,j]=Array.isArray(source)?source:[0,0,0,0]
  const color=Array.isArray(source)?undefined:source
  const n=r-x>40?16:r-x>19?10:7
  const cx=(r+x)*.5,cu=(l+h)*.5
  const radius=(r-x)*.5,rz=Math.min(d-1,depth-d)
  const foot=profile.at(-1)[1]
  contacts.push([cx-radius*foot,cx+radius*foot,y,b,d-Math.min(radius,rz)*foot,d+Math.min(radius,rz)*foot])
  const start=positions.length/3
  for(const [q,size] of profile){
   for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,s=Math.sin(a),c=Math.cos(a)
    const key=(.48+.56*Math.max(0,c-.48*s))*(1-.31*q**5)
    vertex(cx+radius*size*s,y+(b-y)*q,d+Math.min(radius,rz)*size*c,
     cu+(h-l)*.47*size*s,t+(j-t)*q,key,color)
   }
  }
  const end=start+(profile.length-1)*n
  for(let i=0;i<n;i++){
   const next=(i+1)%n
   for(let a=start;a<end;a+=n)quad(a+i,a+n+i,a+n+next,a+next)
   if(i>0&&i<n-1)indices.push(start,start+i,start+next,end,end+next,end+i)
  }
 }
 // Back panels carry a pool of indirect light and shelf contact shadows.
 function backing(y,b,color,lit=1){
  const rows=b-y<36?[[y,.29],[b,.37]]:[[y,.29],[y+6,.82],[y+15,1.12],[y+(b-y)*.43,1],[b-12,.74],[b,.37]]
  const finish=index===6?bronze:[0,3,7,11].includes(index)?timber:plaster
  if(index===6){
   for(let v=y+27;v<b-12;v+=12)rows.push([v,1])
   rows.sort((a,b)=>a[0]-b[0])
  }
  const start=positions.length/3
  for(const [v,key] of rows){
   for(let i=0;i<=48;i++){
    const spread=(v-y)/(b-y)
    const spot=.56+.79*Math.abs(Math.sin(i*Math.PI/12))**(9-7*spread)
    const id=vertex(12*i,v,0,i/48,v/288,key*spot*lit,color,finish)
    receivers.push([id,12*i,v,0])
   }
  }
  for(let i=0;i<rows.length-1;i++)for(let k=0;k<48;k++){
   const a=start+49*i+k
   quad(a,a+49,a+50,a+1)
  }
 }
 function shelf(y,l=0,r=576,wood=walnut){
  block(l,y,r,y+6,depth,1,wood,wood,1,true)
  block(l+1,y+.3,r-1,y+1.3,depth+.35,depth-.2,0xd1aa79)
  block(l,y+6,r,y+7,depth-5,1,dark)
 }
 function wall(color,...shelves){
  let t=0
  for(const y of shelves){backing(t,y,color);shelf(y);t=y+6}
  backing(t,288,color)
 }
 // A shallow spun pan or charger, axis normal to the cabinet.
 function platter(x,y,r,d,source,rim=brass){
  const [u,v,w,h]=source
  const lean=(index===5||index===11) ? .18 : 0
  if(lean){
   const floor=y+r+1
   for(const leg of [x-13,x+13]){
    block(leg-2,floor-3,leg+2,floor,d+11,d-14,walnut)
    block(leg-1,floor-9,leg+1,floor-2,d+10,d+7,brass)
    block(leg-2,y+3,leg+2,floor-2,d-6,d-10,walnut)
   }
  }
  const hub=vertex(x,y,d-3,u,v,1)
  const n=20
  for(let i=0;i<n;i++){
   const a=i*Math.PI*2/n,c=Math.cos(a),s=Math.sin(a)
   vertex(x+r*c,y-r*s,d-r*s*lean,u+w*c,v-h*s,.85+.29*s)
   vertex(x+(r+1)*c,y-(r+1)*s,d-r*s*lean+.3,0,0,1+.38*s,rim)
   vertex(x+(r+1)*c,y-(r+1)*s,d-r*s*lean-4,0,0,.44,rim)
  }
  for(let i=0;i<n;i++){
   const a=hub+1+i*3,b=hub+1+(i+1)%n*3
   indices.push(hub,a,b)
   quad(a,a+1,b+1,b);quad(a+1,a+2,b+2,b+1)
  }
 }
 // Bent tubing in cabinet coordinates. Inverting elevation here keeps the
 // tube winding consistent with the cabinet's outward-facing triangles.
 function tube(path,r,color=iron){
  const curve=new T.CatmullRomCurve3(path.map(([x,y,d])=>new T.Vector3(x,-y,d)))
  const g=new T.TubeGeometry(curve,path.length*2,r,6)
  const {position:p,normal:n}=g.attributes,first=positions.length/3
  for(let i=0;i<p.count;i++){
   const light=.38+1.15*Math.max(0,n.getY(i)*.8+n.getZ(i)*.55-n.getX(i)*.21)
   vertex(p.getX(i),-p.getY(i),p.getZ(i),.5,.45,light,color,bronze)
  }
  for(const i of g.index.array)indices.push(first+i)
  g.dispose()
 }
 // A turned metal part. Each stop gives elevation, radius and edge light.
 function metal(x,d,profile,tint){
  const segments=24
  let prev
  for(const [y,r,gain] of profile){
   const start=positions.length/3
   for(let i=0;i<segments;i++){
    const a=i*2*Math.PI/segments,c=Math.cos(a),s=Math.sin(a)
    const shine=.47+.29*c+.86*Math.max(0,Math.cos(a+.58))**32+.5*Math.max(0,Math.cos(a-1.13))**24
    vertex(x+r*s,y,d+r*c,.5+s*.35,y/320,gain*shine,tint,bronze)
   }
   if(prev!==undefined)for(let i=0;i<segments;i++){
    const j=(i+1)%segments
    quad(prev+i,start+i,start+j,prev+j)
   }
   prev=start
  }
 }
 function stockpot(x,b,r,h,d,source,tint){
  const y=b-h
  // Use just the hammered side of the vessel. The old picture included
  // the stove, countertop and shadow, which wrapped around the sides.
  turn(x-r,y,x+r,b,d,[[0,.98],[.04,1],[.92,1],[.98,.97],[1,.91]],source)
  metal(x,d,[[y-4,0,1.2],[y-3,r*.64,1.22],[y-1,r,.74],
   [y-1,r+1,1.66],[y,r+1,.5],[y+.5,r,1.3]],tint)
  tube([[x-5,y-3,d],[x-4,y-7,d],[x+4,y-7,d],[x+5,y-3,d]],1.12,0x4b3931)
  for(const s of [-1,1]){
   const edge=x+s*(r-1)
   tube([[edge,y+5,d-5],[edge+s*8,y+3,d-5],[edge+s*10,y+3,d],
    [edge+s*8,y+3,d+5],[edge,y+5,d+5]],1.25,tint)
  }
  // Black hob and separate supports under the base.
  turn(x-r,b+2,x+r,b+4,d,disc,0x292523)
  for(const s of [-1,1])block(x+s*r*.65-2,b,x+s*r*.65+2,b+4,d+r*.9,d-r*.9,iron,iron)
 }
 function pan(x,y,r,finish){
  // Pressed copper, a recessed foot and rolled lip. Light the side
  // towards the shop window, and keep the wall-side rim in shade.
  const n=20
  const surface=(a,q,z,k)=>{
   const c=Math.cos(a),s=Math.sin(a)
   return vertex(x+r*q*c,y-r*q*s,z,.52+.41*q*c,.54-.38*q*s,k*(1+.31*s-.22*c),finish,bronze)
  }
  contacts.push([x-r*.86,x+r*.86,y-r*.86,y+r*.86,11,31])
  const hub=surface(0,0,31,.83)
  let previous
  for(const [q,z,k] of [[.67,31,1.06],[.72,30,.55],[.82,31,1.21],[.91,28,.72],[1,16,.56],[1.03,15,1.6],[1.03,13,.68]]){
   const start=positions.length/3
   for(let i=0;i<n;i++)surface(i*2*Math.PI/n,q,z,k)
   for(let i=0;i<n;i++){
    const j=(i+1)%n
    if(previous===undefined)indices.push(hub,start+i,start+j)
    else quad(previous+i,start+i,start+j,previous+j)
   }
   previous=start
  }
 }
 function spray(x,y,b,d,palette,seed,count){
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const green=0x506039
  for(let i=0;i<count;i++){
   const phi=random()*6.283
   const px=x+(random()-.5)*65,py=y+random()*44
   const pz=Math.max(8,Math.min(depth-9,d+Math.cos(phi)*19))
   const dx=px-x
   for(const side of [-1,1]){
    const a=vertex(x-side,b,d,0,0,.8,green)
    vertex(x+side,b,d,0,0,.8,green)
    vertex(px,py,pz,0,0,1,green)
    indices.push(a,a+1,a+2)
   }
   for(const side of [-1,1]){
    const a=vertex(x+dx*.63,b+(py-b)*.63,d+(pz-d)*.63,0,0,.51,green)
    vertex(px+side*10,py+14,pz+3,0,0,.92,green)
    vertex(px+side*15,py+3,pz-5,0,0,1.6,green)
    vertex(px+side*7,py+8,pz+1,0,0,1.14,green)
    quad(a,a+1,a+2,a+3);quad(a,a+3,a+2,a+1)
   }
   const [u,v]=palette[i%palette.length]
   const r=4+random()*4
   turn(px-r,py-r,px+r,py+r,pz,pot,[u-9,v-9,u+9,v+9])
   if(index===7){
    const petal=[0xf7dfaa,0xd98d82,0xac5860,0xe0a6a1,0xe4dda4][Math.min(4,Math.floor(x/69))]
    for(let k=0;k<6;k++){
     const a=k*Math.PI/3+phi
     const point=(q,h,z,key)=>vertex(px+Math.cos(a)*q-Math.sin(a)*h,py+Math.sin(a)*q+Math.cos(a)*h,pz+z,0,0,key,petal)
     const v0=point(.15*r,0,r*.82,.38)
     const tip=r*(.89+.36*random())
     point(r*.65,r*.4,r*1.05,.74);point(tip*.92,r*.29,r*.89,1.16)
     point(tip,0,r*.91,1.26);point(tip*.91,-r*.32,r*.85,1)
     point(r*.65,-r*.38,r,.58)
     quad(v0,v0+1,v0+2,v0+3);quad(v0,v0+3,v0+4,v0+5)
    }
   }
  }
 }
 // Sample a different celadon square for each relief tile. Keep the
 // grout in the physical gap between them.
 function tileUV(i,k){
  const u=i%6,v=(k*3+i)%6
  return [(u+.12)/6,(v+.12)/6,(u+.88)/6,(v+.88)/6]
 }
 // A kettle needs a real arch and spout, with the wall visible between them.
 function kettle(x,b,d,source,color=0x3e3430){
  turn(x-18,b-20,x+18,b,d,pot,source)
  turn(x-10,b-22,x+10,b-20,d,disc,color)
  turn(x-3,b-25,x+3,b-22,d,jar,brass)
  tube([[x-14,b-16,d],[x-14,b-33,d],[x,b-38,d],[x+14,b-33,d],[x+14,b-16,d]],1.18,color)
  tube([[x-15,b-8,d],[x-20,b-11,d],[x-23,b-17,d],[x-28,b-20,d]],2.3,color)
 }
 switch(index){
  case 0: { // Four runs of books, with a taller bay for art and plants.
   wall(0x402f25,74,125,178,229,279)
   function volumes(x,end,b,seed){
    const bands=[[12,196,122,189],[430,557,121,191],[88,270,211,276],[345,559,211,275],[155,443,29,99]]
    for(let k=seed;x<end;k++){
     const [l,r,t,last]=bands[k%bands.length]
     const w=Math.min(end-x,12+k*7%24),h=31+(k*7)%10,front=39+k*3%9
     const u=l+13*k%(r-l-71)
     block(x,b-h,x+w,b,front,front-24,[u,t,u+w*1.9,last],dark)
     x+=w
    }
   }
   block(7,17,124,74,27,5,[9,18,146,100])
   volumes(125,480,74,1)
   block(481,6,571,74,40,2,[477,9,569,99])
   for(const y of [125,178,229,279]){
    const cuts=y===178?[224,349]:[139,288,427]
    let l=7
    for(const r of [...cuts,568]){
     if(y===178&&l===228){
      block(238,139,276,178,44,42,[215,120,276,187],dark)
      block(294,139,332,178,44,42,[301,120,366,187],dark)
     }else volumes(l,r,y,l+y)
     if(r<568)block(r,y-43,r+4,y,51,2,walnut)
     l=r+4
    }
   }
   break
  }
  case 1: { // Gelateria. Grouted tiles behind the freezer.
   wall(0xd8b988,107)
   for(let i=0;i<14;i++)for(let k=0;k<4;k++){
    const u=41*i,v=114+41*k
    block(u+1,v+1,u+41,v+41,2,.2,tileUV(i,k),0x887e64,(k===0?1.48:.83)+.1*Math.sin(i*3+k))
   }
   turn(35,62,86,107,23,pot,[61,63,103,103]);spray(54,24,68,29,[[63,51],[85,41],[52,31]],9,10)
   for(const [x,y,r] of [[132,50,167],[172,31,207],[211,37,241],[245,53,275],[278,50,306],[310,51,350],[354,75,380],[384,36,437],[441,28,497],[501,31,557]])
    if(x<384)turn(x,y,r,107,29)
    else{
     const cx=(x+r)/2
     turn(cx-15,67,cx+15,107,31,jar,[x,y,r,107])
     turn(cx-12,65,cx+12,68,31,disc,iron)
    }
   block(6,113,571,115,24,4,0xffdc88,brass,2.1)
   block(54,139,175,276,56,3,[54,139,175,276],0x877e70)
   block(70,150,146,212,62,55,[70,150,146,212],iron)
   for(let j=0;j<4;j++)turn(192+j*10,165+j%3*7,196+j*10,220,31+j,disc,j===3?dark:0xb0a99a)
   turn(189,211,236,276,32)
   for(const x of [256,317,378])block(x,243,x+58,276,53,7,[x,242,x+58,276],iron)
   for(const [x,y] of [[257,229],[318,226],[379,222]])turn(x,y,x+57,244,30,pot)
   for(const [x,y] of [[434,155],[454,140],[475,152],[498,156]])turn(x,y,x+21,264,31,[[0,1],[1,.19]])
   for(const x of [430,521])block(x,162,x+2,273,46,43,brass)
   for(const y of [163,212,257])block(429,y,524,y+2,47,45,brass)
   block(426,264,525,276,51,10);turn(528,239,572,276,26,bowl)
   shelf(276,0,576,iron)
   break
  }
  case 2: { // A 30 cm bottle and a 22 cm stemmed glass.
   wall(0x805033,69,130,195,257)
   const labels=[42,70,96,123,155,178,200,227,256,282,309,334,358,383,409,443]
   function bottles(start,count,y,seed){
    for(let k=0;k<count;k++){
     const i=k+seed,x=start+16*k,u=labels[i%labels.length]
     const h=42+i*3%5,d=31+i*11%13
     turn(x,y-h,x+11.8,y,d,bottle,[u-10,147,u+10,244])
    }
   }
   // Two wooden crates and a small decanter at the ends break the runs.
   for(const [x,y] of [[17,69],[484,195]]){
    block(x,y-33,x+70,y,48,4,walnut)
    for(const h of [y-30,y-6])block(x,h,x+70,h+2,49,47,brass)
    block(x+26,y-20,x+44,y-14,49,47,dark)
   }
   bottles(106,28,69,3)
   bottles(28,14,130,1)
   block(277,77,554,81,43,7,brass)
   for(let i=0;i<13;i++){
    const x=286+21*i,d=30+i%2*6
    turn(x-4,81,x+4,82,d,disc,0xba966c)
    turn(x-.65,82,x+.65,98,d,disc,0xd5c8ae)
    const u=288+28*(i%10)
    turn(x-6,96,x+6,113,d,[[0,.26],[.24,.83],[.56,1],[1,.81]],[u-10,59,u+10,89])
   }
   bottles(20,28,195,12)
   bottles(21,12,257,6)
   bottles(246,13,257,8)
   for(const x of [216,224,232])block(x,203,x+2,257,45,3,walnut)
   turn(483,219,530,257,32,pot,[488,204,550,249])
   for(const y of [195,257])block(466,y-55,469,y,depth-2,1,walnut)
   break
  }
  case 3: { // Hi-fi cabinetry
   const lp=lpSize/unit
   // Keep the depth and height of every bundle equal to a jacket. Sample
   // narrow runs of real spines, leaving a little play between bundles.
   function row(l,r,b,seed){
    const runs=[[7,93],[104,162],[432,509],[520,572]]
    for(let x=l,k=seed;x<r;k++){
     const [a,z]=runs[k%4]
     const w=Math.min(r-x,14+k*13%24),span=w*1.25
     const u=a+(z-a-span)*((k*7%17)/17)
     const front=lp+6+k%6
     block(x,b-lp,x+w,b,front,front-lp,[u,13,u+span,89],dark)
     x+=w
    }
   }
   wall(0x493429,61,119,220,278)
   for(const [b,split] of [[61,[116,231,346,461]],[119,[110,199,377,466]],[278,[95,194,289,394,494]]]){
    let x=5
    for(const end of [...split,571]){
     if(b===119&&end===377){
      for(const [i,art] of jackets.entries()){
       const start=211+i*55
       block(start,b-lp,start+lp,b,51,49,art,dark)
      }
     }else row(x,end,b,x+b)
     if(end<571)block(end,b===61?0:b-51,end+3,b,depth-1,1,walnut)
     x=end+3
    }
   }
   // A single playable system. Leave headroom over the deck and space
   // between the speaker cabinets and the rest of the equipment.
   for(const [i,x] of [28,501].entries()){
    block(x,139,x+47,218,57,11,monitors[i],0x58341f)
    block(x+2,218,x+45,220,54,13,dark)
   }
   for(const x of [96,388]){
    row(x,x+90,220,x)
    for(const side of [x-2,x+90])block(side,173,side+2,220,54,9,walnut)
   }
   block(205,198,273,220,59,6,[139,197,288,243])
   block(286,197,350,220,55,9,[302,200,417,239],iron)
   turn(355,215,382,220,35,disc,brass)
   turn(367,180,370,216,35,disc,brass)
   turn(352,165,385,187,35,[[0,.23],[.12,.57],[.48,.89],[1,1]],0xffdd91)
   break
  }
  case 4: { // Tea caddies and iron kettles
   wall(0xb59769)
   shelf(70,179);shelf(148,179)
   turn(40,223,97,248,32,bowl,[29,215,112,248]);spray(73,81,224,31,[[111,90],[119,90],[59,148]],41,14)
   const tins=[[195,16,233,68],[239,31,270,68],[275,32,321,68],[329,35,377,68],[382,47,412,68]]
   for(let k=0;k<10;k++){
    const x=196+24*k,d=29+(k%3)*6
    turn(x,43,x+18,70,d,disc,tins[k%5])
    turn(x-.4,41,x+18.4,44,d,disc,0x846237)
   }
   for(let k=0;k<3;k++)block(449+k*39,30,483+k*39,70,37,11,[418,20,463,67],walnut)
   for(const x of [217,247,279,312])turn(x,126,x+14,148,34,[[0,1],[.34,.7],[.53,.35],[1,.48]],[x,105,x+24,148])
   for(let j=0;j<5;j++)turn(350+39*j,129,379+39*j,148,28+j%2*11,bowl,j%2?[432,106,489,148]:[359,106,418,148])
   for(const [i,x] of [193,286,376].entries()){
    block(x-35,244,x+32,248,55,8,dark)
    kettle(x,244,31,[[169,203,227,243],[261,212,320,243],[352,205,392,244]][i],i===2?0xc5aa7b:0x39312d)
   }
   block(489,161,558,248,53,7);shelf(248)
   break
  }
  case 5: { // Plaster recesses
   const clay=0xd1b28a
   wall(0xe8b878)
   for(const [y,b] of [[1,22],[101,118],[168,184],[258,287]])block(1,y,575,b,depth,1,clay,clay)
   for(const x of [239,375])block(x,22,x+16,101,depth,1,clay,clay)
   for(const [x,y,r] of [[37,46,91],[102,69,140],[153,54,212],[272,31,309],[398,55,449],[493,67,533]])turn(x,y,r,101,30,vase)
   turn(316,81,359,101,33,bowl)
   for(const x of [45,116,190,270,324,398,454,513])turn(x,132,x+48,168,26+x%11,bowl)
   platter(81,220,37,20,[81,222,33,34],0xb1916c)
   for(const [x,y,r] of [[137,226,202],[221,215,283],[304,206,346],[374,224,432],[459,216,544]]){
    const cx=(x+r)/2,w=Math.min(52,r-x)
    turn(cx-w/2,258-(258-y)*w/(r-x),cx+w/2,258,31,bowl,[x,y,r,258])
   }
   break
  }
  case 6: { // Noodle kitchen
   // Brushed backsplash with narrow shadow joints behind the cookware.
   wall(0x948d80)
   for(let x=96;x<576;x+=96)block(x,25,x+.62,261,.4,.1,0x605548)
   block(4,4,571,25,50,3,undefined,iron)
   shelf(98,0,342,iron)
   for(const [x,y,r] of [[20,44,76],[85,49,136],[144,42,197],[201,53,245],[247,45,298]]){
    const cx=(x+r)/2
    turn(cx-17,98-(98-y)*.64,cx+17,98,32,bowl,[x,y,r,98])
   }
   for(const x of [11,329,554])block(x,25,x+4,101,18,2,iron)
   block(335,37,557,40,26,4,iron)
   for(const x of [13,162,327]){
    block(x,104,x+4,129,10,2,iron)
    tube([[x+2,126,9],[x+2,125,13],[x+2,104,41]],1.22,iron)
   }
   for(const x of [32,72,112]){
    tube([[x,103,32],[x,110,32],[x+4,115,32],[x+4,150,32]],1.28,walnut)
    turn(x-8,149,x+16,179,32,[[0,1],[.9,.79],[1,.56]],[58,153,77,180])
    metal(x+4,32,[[149,12,1.7],[151,12,.74]],0xb8b3a7)
   }
   for(const [x,r] of [[371,20],[427,17],[478,13],[527,15]]){
    tube([[x,37,25],[x,43,29],[x,51,24],[x,111-r,22]],1.8,brass)
    block(x-3,99-r,x+3,111-r,26,16,brass)
    pan(x,107,r,x<474?0xbf7147:0x9e9a91)
   }

   // The 438 mm ledge leaves room behind the stockpots, even at the lid.
   shelf(261,0,576,iron)
   block(158,246,464,261,depth,3,iron,iron)
   block(159,246,463,248,depth+.38,depth-.3,0xbab7a6)
   block(158,239,464,246,8,3,iron,iron)
   for(let i=0;i<12;i++)block(273+6*i,251,276+6*i,256,depth+.3,depth-.1,0x252321)
   for(const x of [193,240,396,437])block(x-5,249,x+5,258,depth+3,depth,0x292523,iron)
   stockpot(231,242,25,51,33,[211,183,302,243],0xbebbb4)
   stockpot(395,242,22,31,35,[396,201,468,239],0xb56a3c)
   // Hinged wall spout and the chopstick cylinder on the counter.
   tube([[186,197,0],[186,197,10],[186,170,13],[189,166,15],[222,166,23],[225,170,25],[225,175,25]],1.45,0xaaa9a4)
   turn(294,219,323,246,40,disc,[318,222,353,254])
   metal(308.5,40,[[219,13,1.6],[219,15,1.7],[221,15,.75]],0xb1ada4)
   for(let k=0;k<8;k++){
    const u=300+k*2.2
    tube([[u,223,38+k%3],[u+2*k-3,195+k*7%11,40]],.76,0xd9a56b)
   }
   for(let k=0;k<4;k++){
    const b=261-k*11
    turn(80,b-11,130,b,34,disc,[106,201+k*10,174,211+k*10])
    turn(79.5,b-2,130.5,b,34,disc,0x99623b)
   }
   for(const x of [23,47]){
    turn(x,234,x+19,261,34,jar,0x514136)
    turn(x+2,229,x+17,235,34,disc,0x302822)
    turn(x-.2,241,x+19.2,255,34,disc,x===23?0xbb8759:0xe8cda1)
   }
   block(488,249,565,261,54,9,iron,iron)
   for(const [x,n] of [[507,4],[544,6]])for(let j=0;j<n;j++){
    const b=249-j*5
    turn(x-15,b-10,x+15,b,34,bowl,[90,72,133,96])
   }
   break
  }
  case 7: { // Flower buckets. Stagger the bouquets along the counter.
   wall(0x54402b)
   block(10,6,567,63,17);shelf(63)
   spray(256,60,164,21,[[194,40],[221,46],[302,160]],7,11)
   block(12,70,568,72,30,1,0xffc078,walnut,1.72)
   block(497,66,566,168,23)
   for(const [x,y,r] of [[43,136,100],[119,156,164],[180,136,211],[222,143,260],[269,115,304],[537,191,568]]){
    const d=24+x%17
    turn(x,199,r,265,d,[[0,1],[1,.8]])
    spray((x+r)/2,y-38,206,d,[[x+10,y],[x+16,y+12],[r-5,y]],x,16)
   }
   spray(313,92,249,28,[[319,168],[331,135],[347,148]],3,19)
   turn(287,214,350,265,27,jar,[44,202,94,261])
   turn(357,219,410,265,34,jar)
   turn(417,210,474,265,34,jar,[43,205,86,261])
   spray(444,137,220,35,[[440,183],[445,173],[455,189]],7,15)
   shelf(265)
   break
  }
  case 8: { // Rice tub and crockery
   wall(0xc29261)
   block(10,4,566,48,52)
   shelf(113,184,546);shelf(167,63,546);shelf(253)
   for(const [x,y,r] of [[199,81,240],[252,83,297],[314,87,345],[359,86,384]])turn(x,y,r,113,29,bowl)
   for(const x of [408,471])turn(x,86,x+48,113,30,bowl,[397,75,500,113])
   turn(81,86,126,167,26,vase)
   for(const x of [143,186,233,285,320,365])turn(x,136,x+33,167,34,bowl)
   turn(472,145,520,167,30,bowl,[455,135,538,167])
   turn(78,219,132,253,31,disc,[58,201,152,251])
   turn(77,216,133,220,31,disc,0xc08951)
   block(95,213,115,216,34,28,walnut)
   for(const x of [44,146])turn(x,236,x+22,253,33,bowl,[201,214,240,253])
   for(const x of [201,254,306,343])turn(x,214,x+39,253,26+x%13,bowl)
   kettle(444,253,31,[416,221,466,251]);turn(494,211,527,253,28,disc)
   break
  }
  case 9: { // Copper canopy, tiled splashback
   wall(0x766a40)
   for(let i=0;i<13;i++)for(let k=0;k<6;k++){
    const u=44*i,v=74+32*k
    block(u+1,v+1,u+44,v+32,2,.1,tileUV(i,k),iron,.29+.07*Math.sin(i*7+k))
   }
   block(25,7,552,72,57,3,undefined,0x915638)
   block(19,70,557,77,61,4,0xbc805c)
   block(54,91,533,94,26,20,brass)
   for(const [x,y,r] of [[96,149,15],[146,161,21],[202,152,17],[263,164,23],[327,157,18],[389,154,18],[451,143,14],[493,141,12]]){
    block(x-1.8,90,x+1.8,y-r+5,24,20,brass)
    block(x-3.1,y-r-5,x+3.1,y-r+3,24,16,iron)
    pan(x,y,r,x===327?0x403b35:x%2?0xbf7643:0xb46437)
   }
   turn(13,211,57,264,30,jar);turn(74,224,104,264,39,jar)
   block(110,246,332,264,56,4,undefined,iron)
   stockpot(191,242,19,26,32,[178,217,219,235],0xb86740)
   stockpot(274,242,16,16,35,[250,228,280,239],0xb86740)
   for(const x of [341,401,458])turn(x,213,x+51,264,29,disc)
   turn(513,201,554,264,31,disc);shelf(264,0,576,iron)
   break
  }
  case 10: { // The soba shop. All four sieves are open to the backboard.
   wall(0x946335)
   // Sweep two interlaced families of strips over a shallow bowl.
   // Rotate the plait in the plane of the wall; the rim tips forward.
   function sieve(cx,cy,r,pitch,angle,lean){
    const n=48,scale=Math.cos(angle),sin=Math.sin(angle)
    function point(u,v,h,shade,dye=0xe0af69){
     const x=u*scale-v*sin,y=u*sin+v*scale
     return vertex(cx+x,cy-y,13+h+y*lean,0,0,shade*(.87+.22*y/r),dye)
    }
    for(let axis=0;axis<2;axis++){
     for(let k=-pitch+1;k<pitch;k++){
      const count=Math.ceil(Math.sqrt(pitch*pitch-k*k))
      for(let j=-count;j<=count;j++){
       const step=.94*r/pitch,off=(axis+k+j)&1
       const cross=Math.min(1,Math.sqrt(pitch*pitch-k*k)/Math.max(1,Math.abs(j)))
       const x=j*step*cross,y=k*step
       const h=7*(x*x+y*y)/(r*r)+(off?.59:-.59)
       for(const side of [-1,1]){
        const s=y+side*step*.31
        point(axis?-s:x,axis?x:s,h,(off?1.3:.59)*(side>0?.83:1))
       }
       if(j!==-count){
        const a=positions.length/3-4
        quad(a,a+2,a+3,a+1)
       }
      }
     }
    }
    // Rounded bamboo binding with darker inner wall and intermittent ties.
    let prev
    for(const [ratio,h,light] of [[.89,4,.49],[.92,13,.71],[.95,14,1.35],
     [1,13,.97],[1,11,.82],[.99,10,1.13],[.97,4,.48],[.91,-2,.36]]){
     const first=positions.length/3
     for(let j=0;j<n;j++){
      const a=2*Math.PI*j/n
      point(Math.cos(a)*r*ratio,Math.sin(a)*r*ratio,h,light,j%6===0?0x97602e:0xe5b477)
     }
     if(prev!==undefined)for(let j=0;j<n;j++){
      const k=(j+1)%n
      quad(prev+j,first+j,first+k,prev+k)
     }
     prev=first
    }
    contacts.push([cx-r*.56,cx+r*.56,cy-r*.56,cy+r*.56,12,24])
    block(cx-2,cy-r-8,cx+2,cy-r+4,17,1,brass)
    turn(cx-3,cy-r-5,cx+3,cy-r+1,18,jar,brass)
   }
   for(let i=0;i<6;i++){
    const l=8+i*91
    for(let j=0;j<14;j++){
     const t=j/14,u=(j+1)/14
     for(const f of [t,u]){
      const x=l+f*86,h=54+2*Math.cos(f*6+i)
      const d=33+Math.sin(f*10+i)*3
      vertex(x,6,33,x,6,.69)
      vertex(x,h,d,x,52,.93+.23*Math.sin(10*f+i))
     }
     const a=positions.length/3-4
     quad(a,a+1,a+3,a+2)
    }
   }
   sieve(187,111,48,10,.67,.083)
   sieve(283,111,35,7,.15,.16)
   sieve(368,103,34,9,-.65,.11)
   sieve(462,96,37,8,.81,.13)
   turn(13,210,54,257,26,vase,[5,201,58,257])
   turn(70,232,125,257,31,bowl,[45,219,148,257])
   for(let i=0;i<22;i++){
    const y=173+i*3.8
    block(157,y,233,y+3.45,14+Math.sin(i)*.35,9,0xbd8950)
   }
   for(const x of [169,197,221])block(x,173,x+1.4,257,15,12,dark)
   turn(169,227,216,257,37,bowl,[176,228,215,253])
   for(const [x,w,layers] of [[261,100,5],[370,94,6]]){
    for(let i=0;i<layers;i++){
     const l=x+Math.sin(5*i)*2,y=257-14*i,d=41+Math.sin(1.4*i)*4
     block(l+3,y-6,l+w-3,y,d-3,6,0x21191b,dark)
     block(l,y-13,l+w,y-5,d,4,0x291b1a,0x421e17)
     block(l,y-14,l+w,y-12.6,d+.6,4,0xa44224,0x802916)
     for(const t of [l+4,l+w-5])block(t,y-10,t+1.7,y-8,d+.3,d,brass)
    }
   }
   for(let j=0;j<7;j++){
    const x=480+j*11
    turn(x,167+(j*7)%19,x+9,257,17,disc,j%2?0xc78e50:0xe1b77b)
   }
   // Rolled noodles, inset between front and back rails.
   block(402,226,567,257,50,47,walnut)
   for(const x of [402,562])block(x,227,x+5,257,69,47,0xb2804b)
   for(let i=0;i<4;i++)for(let j=0;j<13;j++){
    const cx=426+38*i+2.8*Math.cos(j*3+i),cy=242+2*Math.sin(i*7+j)
    const radius=16-.63*j
    for(let k=0;k<=16;k++){
     const a=Math.PI*k/16+.35*Math.sin(i+j)+.1*i
     const d=53+j*.81+1.6*Math.sin(3*a+j)
     const wave=1.7*Math.sin(4*a+i+j*.45)
     for(const [dr,h,gain] of [[1,0,.42],[0,.85,1.15],[-1,0,.68]]){
      vertex(cx+(radius+dr+wave)*Math.cos(a),cy-(radius+dr+wave)*Math.sin(a)*.68+j*.34,d+h,0,0,gain,0xd8bb8f)
     }
     if(k){
      const v=positions.length/3-6
      quad(v,v+3,v+4,v+1)
      quad(v+1,v+4,v+5,v+2)
     }
    }
   }
   block(402,244,567,257,69,66,walnut)
   shelf(257)
   break
  }
  case 11: { // Glazed stoneware
   wall(0x674026,154)
   for(const [x,y,r] of [[49,86,100],[116,96,162],[168,109,220]])turn(x,y,r,136,28,bowl)
   block(33,136,231,154,55,4,undefined,0x766258)
   turn(243,39,305,154,32,bottle);turn(307,67,355,154,23,bottle)
   turn(374,88,416,129,32,vase);block(369,129,427,154,49)
   platter(471,116,37,24,[471,115,32,32]);turn(518,87,563,154,32,vase)
   turn(57,223,113,254,31,bowl,[44,207,140,254]);block(29,254,143,270,55,4,undefined,0x766258)
   turn(150,218,201,270,29,bowl);turn(215,203,265,270,31,pot)
   turn(293,237,343,270,29,bowl,[282,226,350,270]);turn(369,204,425,251,31,pot)
   for(const x of [449,502])turn(x,231,x+42,251,33,bowl)
   block(361,251,561,270,53,4,undefined,0x766258);shelf(270)
   break
  }
  case 12: { // Paper boxes and trays of confectionery
   wall(0xcba079)
   for(const [x,y,r] of [[136,51,207],[213,38,306],[313,45,390],[398,49,469],[476,43,564]])block(x,y,r,86,40+x%15,3,undefined,0xbf9c73)
   shelf(86,108)
   for(const x of [145,226,325,375,456])block(x,119,x+(x===325?44:78),168,34+x%19,2,undefined,0xb99169)
   shelf(168,110)
   turn(4,162,49,262,26,vase)
   for(const [i,u] of [56,145,211,316,403,487].entries()){
    const x=58+i*86
    block(x,245,x+78,262,56,3,[u,245,u+78,262])
    for(let i=0;i<5;i++){
     const sample=u+1+(i%3)*25,l=x+5+i*14
     turn(l,234,l+12,245,33+i%2*8,pot,[sample,222,sample+24,245])
    }
   }
   shelf(262)
   break
  }
  case 13: { // Chinese tea and bonsai
   wall(0xd6b387)
   shelf(99,107,561);shelf(180);shelf(259)
   const tins=[112,149,194,245,290,343,389,439,486,526]
   for(let i=0;i<15;i++){
    const x=122+i*27+Math.floor(i/5)*11,u=tins[i%10],d=26+i*7%17
    turn(x,64,x+20,99,d,disc,[u,35,u+35,99])
    turn(x-.4,62,x+20.4,65,d,disc,0xb79155)
   }
   turn(26,158,82,180,30,bowl,[13,150,89,180]);spray(54,89,152,30,[[45,87],[62,83],[43,90]],4,10)
   for(const x of [125,205,264,315])turn(x,159,x+30,180,31,pot,[x,150,x+43,180])
   for(const x of [393,461,529])kettle(x,180,31,[x-10,155,x+15,177],0x884532)
   for(const x of [25,57,89,122,159,189,218,250,288,329,363,394,428,474])turn(x,232,x+28,259,22+x%23,bowl)
   turn(528,185,568,259,30,jar)
   break
  }
  default: throw Error('Unknown shop elevation '+index)
 }
 // Bake a soft contact term once, into only the vertices that receive
 // it. Project onto the decking and backboard, without per-frame lights.
 for(const [id,u,v,d] of receivers){
  let ao=1
  for(const [x,r,t,b,back,front] of contacts){
   if(d && Math.abs(v-b)>1)continue
   const dx=Math.max(0,x-u,u-r)
   const dy=d?Math.max(0,back-d,d-front):Math.max(0,t-v,v-b)
   const distance=d?(dx*dx+dy*dy)/85:(dx*dx+dy*dy+back*back)/570
   ao=Math.min(ao,1-(index===6&&!d?.44:.74)/(1+distance*distance))
  }
  for(let j=0;j<3;j++)colors[3*id+j]*=ao
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 return geometry
}
