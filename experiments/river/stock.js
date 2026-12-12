import * as T from 'three'

// Use the fourteen elevations as a UV library. Coordinates in each bay are
// 576 × 288, top down. Depth runs from the backboard towards the pavement.
// Build indexed solids directly in world space so a walk past the whole
// arcade still costs a single opaque draw per pass.
export function stockRoom(index,center,width,base){
 const positions=[],colors=[],uv=[],indices=[]
 const unit=width/576
 const left=index%2*576,top=Math.floor(index/2)*288
 const rgb=new T.Color()
 const walnut=0x805438, dark=0x3d2b22, brass=0xc5995d, iron=0x585453
 const depth=.438/unit
 function vertex(x,y,d,u,v,key,color){
  positions.push(10.684-unit*d,base+unit*(288-y),center+unit*(x-288))
  // Plain surfaces use a solid vertex colour, independent of the atlas.
  uv.push(color===undefined?(left+u)/1152:-1,1-(top+v)/2016)
  rgb.set(color??0xffffff)
  const falloff=.62+.38*Math.min(1,x/42,(576-x)/42,y/25,(300-y)/38)
  const k=falloff*key
  colors.push(k*rgb.r,k*rgb.g*.93,k*rgb.b*.83)
  return positions.length/3-1
 }
 function quad(a,b,c,d){indices.push(a,b,c,a,c,d)}
 // Front, two cheeks, lid and underside. The back faces the wall.
 function block(x,y,r,b,front,back=1,source=[x,y,r,b],side=walnut,light=1){
  const [l,t,h,j]=Array.isArray(source)?source:[0,0,0,0]
  const color=Array.isArray(source)?undefined:source
  const face=(a,c,e,f,tint,key)=>{
   const i=vertex(...a,l,t,key,tint)
   vertex(...c,l,j,key,tint);vertex(...e,h,j,key,tint);vertex(...f,h,t,key,tint)
   quad(i,i+1,i+2,i+3)
  }
  const a=[x,y,front],c=[x,b,front],e=[r,b,front],f=[r,y,front]
  const g=[x,y,back],k=[x,b,back],m=[r,b,back],n=[r,y,back]
  face(a,c,e,f,color,light)
  face(g,k,c,a,side,.55);face(f,e,m,n,side,.34)
  face(g,a,f,n,side,1.12);face(c,k,m,e,side,.22)
 }
 // Each section is [height from top, fraction of radius]. Wrap the
 // front elevation around the rim, with a quieter return into the shelf.
 const jar=[[0,.83],[.1,1],[.92,1],[1,.82]]
 const bowl=[[0,1],[.12,1],[.72,.8],[1,.48]]
 const bottle=[[0,.28],[.26,.29],[.39,.87],[.46,1],[.97,1],[1,.85]]
 const vase=[[0,.52],[.11,.44],[.35,.94],[.56,1],[.96,.69],[1,.59]]
 const pot=[[0,.78],[.18,.98],[.55,1],[.93,.74],[1,.6]]
 const disc=[[0,1],[1,1]]
 function turn(x,y,r,b,d,profile=jar,source=[x,y,r,b],squash=1){
  const [l,t,h,j]=Array.isArray(source)?source:[0,0,0,0]
  const color=Array.isArray(source)?undefined:source
  const n=r-x>40?16:10
  const cx=(r+x)*.5,cu=(l+h)*.5
  const radius=(r-x)*.5,rz=Math.min(d-1,depth-d)*squash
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
   if(i>0&&i<n-1)indices.push(start,start+next,start+i,end,end+i,end+next)
  }
 }
 // Back panels carry a pool of indirect light and shelf contact shadows.
 function backing(y,b,color,lit=1){
  const rows=[[y,.26],[y+9,.53],[y+(b-y)*.39,1],[b-8,.71],[b,.29]]
  const start=positions.length/3
  for(const [v,key] of rows){
   for(let i=0;i<=16;i++){
    const spot=.65+.35*Math.cos((i-2)*Math.PI/2)**2
    vertex(36*i,v,0,0,0,key*spot*lit,color)
   }
  }
  for(let i=0;i<4;i++)for(let k=0;k<16;k++){
   const a=start+17*i+k
   quad(a,a+17,a+18,a+1)
  }
 }
 function shelf(y,l=0,r=576,wood=walnut){
  block(l,y,r,y+6,depth,1,wood,wood)
  block(l+1,y+.3,r-1,y+1.3,depth+.35,depth-.2,0xd1aa79)
  block(l,y+6,r,y+7,depth-5,1,dark)
 }
 function wall(color,...shelves){
  let t=0
  for(const y of shelves){backing(t,y,color);shelf(y);t=y+6}
  backing(t,288,color)
 }
 function spines(x,y,r,b){
  for(let l=x,i=0;l<r;i++){
   const h=Math.min(r,l+[16,27,11,22,12,32][i%6])
   block(l,y,h,b,depth-6-(i*7%13),1,[l,y,h,b],dark)
   l=h
  }
 }
 switch(index){
  case 0: { // Bookcases and two face-out art books
   wall(0x402f25,100,193)
   block(7,17,147,100,27)
   spines(147,16,474,100)
   block(474,8,571,100,40)
   spines(9,115,206,193);spines(374,113,568,193)
   block(209,119,281,193,50,42);block(297,118,371,193,46,39)
   spines(9,202,566,278);shelf(278)
   break
  }
  case 1: { // Gelateria. Grouted tiles behind the freezer.
   wall(0xd8b988,107)
   for(let i=0;i<14;i++)for(let k=0;k<4;k++){
    const u=41*i,v=114+41*k
    block(u+1,v+1,u+41,v+41,2,.2,[256,169,276,188],0x887e64,.73+.12*Math.sin(i*3+k))
   }
   block(7,11,126,107,21)
   for(const [x,y,r] of [[132,50,167],[172,31,207],[211,37,241],[245,53,275],[278,50,306],[310,51,350],[354,75,380],[384,36,437],[441,28,497],[501,31,557]])
    turn(x,y,r,107,29)
   block(54,139,175,276,56,3,[54,139,175,276],0x877e70)
   block(70,150,146,212,62,55,[70,150,146,212],iron)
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
  case 2: { // Bottles and stemware
   wall(0x936035,122)
   block(11,14,77,122,27)
   for(const x of [80,105,131,159,191,219,243])turn(x,34,x+25,122,27+x%13,bottle)
   for(let i=0;i<10;i++){
    const x=273+28*i
    turn(x,19,x+26,95+i%3*4,27+i%2*12,[[0,1],[.05,.18],[.48,.12],[.63,.79],[.84,1],[1,.71]])
    block(x-1,10,x+28,19,43,5,brass)
   }
   for(const x of [31,55,81,107,133,162,190,218,245,270,296,322,347,372,400,428,454])
    turn(x,144,x+24,251,22+x%24,bottle)
   turn(489,203,558,251,33,pot);shelf(251)
   break
  }
  case 3: { // Hi-fi cabinetry
   wall(0x39271d,92)
   spines(7,10,166,92);spines(436,10,568,92)
   for(const x of [174,260,348])block(x,20,x+79,92,42+x%11,34)
   for(const x of [13,480]){
    block(x,106,x+83,246,59,3,[x,106,x+83,246],0x58341f)
    block(x-1,107,x+1,245,60,52,brass)
   }
   spines(100,113,137,246)
   for(const x of [143,192,241,289,393])block(x,109,x+48,185,19,2,[143,114,191,181],dark)
   shelf(185,138,462)
   block(138,196,289,246,57,4)
   block(295,198,421,246,55,9,[295,198,421,246],iron)
   turn(374,151,408,185,30,vase)
   turn(424,235,475,246,33,disc,brass)
   turn(446,172,452,236,33,disc,brass)
   turn(421,145,477,190,33,[[0,.19],[.15,.58],[.5,.85],[1,1]])
   shelf(246)
   break
  }
  case 4: { // Tea caddies and iron kettles
   wall(0xb59769)
   shelf(70,179);shelf(148,179)
   block(10,6,169,248,20)
   for(const [x,y,r] of [[192,15,233],[239,31,270],[275,32,321],[329,35,377],[382,47,412]])
    turn(x,y,r,70,27)
   block(416,19,465,70,42);block(472,8,510,70,36)
   for(const x of [217,247,279,312])turn(x,105,x+24,148,34,[[0,1],[.34,.7],[.53,.35],[1,.48]])
   turn(359,106,418,148,27,bowl);turn(432,106,489,148,37,bowl)
   for(const x of [162,250,339])turn(x,207,x+76,248,32,pot)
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
   turn(40,192,120,258,24,pot,undefined,.3)
   for(const [x,y,r] of [[137,226,202],[221,215,283],[304,206,346],[374,224,432],[459,216,544]])turn(x,y,r,258,31,bowl)
   break
  }
  case 6: { // Noodle kitchen
   wall(0x8b8173)
   block(4,4,571,25,50,3,undefined,iron)
   shelf(98,0,342,iron)
   for(const x of [15,81,153,221,278])turn(x,44,x+53,98,30,bowl)
   for(const x of [10,51,93]){
    block(x+16,104,x+19,141,38,35,iron)
    turn(x,141,x+32,182,36,jar)
   }
   for(const x of [350,413,474,517]){
    block(x+16,25,x+19,90,23,20,brass)
    turn(x,83,x+41,138,23,jar,undefined,.36)
   }
   turn(65,198,169,261,32,disc);turn(202,177,307,261,29,jar)
   turn(320,213,359,261,38,disc);turn(389,186,483,261,32,jar)
   block(501,214,569,261,46,3,undefined,iron)
   shelf(261,0,576,iron)
   break
  }
  case 7: { // Flower buckets. Stagger the bouquets along the counter.
   wall(0x54402b)
   block(10,6,567,63,17);shelf(63)
   block(497,66,566,168,23)
   for(const [x,y,r] of [[43,136,100],[119,156,164],[180,136,211],[222,143,260],[269,115,304],[537,191,568]]){
    const d=24+x%17
    turn(x,199,r,265,d,[[0,1],[1,.8]])
    const m=(x+r)/2
    turn(m-3,y+9,m+3,204,d,disc,0x394326)
    turn(x-14,y-40,r+11,203,d,[[0,.26],[.23,.8],[.54,1],[.76,.84],[1,.31]])
   }
   turn(143,17,297,156,18,pot)
   turn(307,83,390,239,23,vase)
   turn(357,219,410,265,34,jar)
   turn(417,102,474,265,36,[[0,.32],[.25,.99],[.77,.67],[1,.42]])
   shelf(265)
   break
  }
  case 8: { // Rice tub and crockery
   wall(0xc29261)
   block(10,4,566,48,52)
   shelf(113,184,546);shelf(167,63,546);shelf(253)
   for(const [x,y,r] of [[199,81,240],[252,83,297],[314,87,345],[359,86,384],[397,75,500]])turn(x,y,r,113,29,bowl)
   turn(81,86,126,167,26,vase)
   for(const x of [143,186,233,285,320,365])turn(x,136,x+33,167,34,bowl)
   turn(455,135,538,167,24,bowl)
   turn(47,195,167,253,30,disc)
   for(const x of [201,254,306,343])turn(x,214,x+39,253,26+x%13,bowl)
   turn(406,212,477,253,31,pot);turn(494,211,527,253,28,disc)
   break
  }
  case 9: { // Copper canopy, tiled splashback
   wall(0x766a40)
   for(let i=0;i<13;i++)for(let k=0;k<6;k++){
    const u=44*i,v=74+32*k
    block(u+1,v+1,u+44,v+32,2,.1,[412,188,433,203],iron,.56+.26*Math.sin(i*7+k))
   }
   block(25,7,552,72,57,3,undefined,0x915638)
   block(19,70,557,77,61,4,0xbc805c)
   block(54,91,533,94,26,20,brass)
   for(const x of [85,124,166,211,249,291,331,374,426,461]){
    block(x+16,94,x+18,131,22,17,brass)
    turn(x,124,x+35,174,21,jar,undefined,.27)
   }
   turn(13,211,57,264,30,jar);turn(74,224,104,264,39,jar)
   block(110,246,332,264,56,4,undefined,iron)
   turn(174,210,223,246,27,disc);turn(244,227,296,246,33,disc)
   for(const x of [341,401,458])turn(x,213,x+51,264,29,disc)
   turn(513,201,554,264,31,disc);shelf(264,0,576,iron)
   break
  }
  case 10: { // Bamboo sieves
   wall(0x9a7449)
   for(const x of [7,97,187,277,367,457])block(x,6,x+85,55,35,30)
   for(const [x,y,r] of [[138,60,236],[251,71,319],[341,65,403],[437,56,503]])turn(x,y,r,y+r-x,11,pot,undefined,.38)
   turn(5,201,58,257,19,vase);turn(45,219,148,257,38,bowl)
   block(157,173,231,257,27)
   block(291,172,405,257,41);block(417,159,484,257,33)
   block(403,224,568,257,57,42);shelf(257)
   break
  }
  case 11: { // Glazed stoneware
   wall(0x674026,154)
   for(const [x,y,r] of [[49,86,100],[116,96,162],[168,109,220]])turn(x,y,r,136,28,bowl)
   block(33,136,231,154,55,4)
   turn(243,39,305,154,32,bottle);turn(307,67,355,154,23,bottle)
   turn(374,88,416,129,32,vase);block(369,129,427,154,49)
   turn(433,72,508,154,19,pot,undefined,.4);turn(518,87,563,154,32,vase)
   turn(44,207,140,254,31,bowl);block(29,254,143,270,55)
   turn(150,218,201,270,29,bowl);turn(215,203,265,270,31,pot)
   turn(282,226,350,270,26,bowl);turn(369,204,425,251,31,pot)
   for(const x of [449,502])turn(x,231,x+42,251,33,bowl)
   block(361,251,561,270,53);shelf(270)
   break
  }
  case 12: { // Paper boxes and trays of confectionery
   wall(0xcba079)
   for(const [x,y,r] of [[136,51,207],[213,38,306],[313,45,390],[398,49,469],[476,43,564]])block(x,y,r,86,40+x%15,3,undefined,0xbf9c73)
   shelf(86,108)
   for(const x of [145,226,325,375,456])block(x,119,x+(x===325?44:78),168,34+x%19,2,undefined,0xb99169)
   shelf(168,110)
   turn(4,162,49,262,26,vase)
   for(const x of [56,145,211,316,403,487]){
    block(x,245,x+78,262,56,3)
    for(let i=0;i<3;i++)turn(x+1+i*25,222,x+25+i*25,245,31+i*5,pot)
   }
   shelf(262)
   break
  }
  case 13: { // Chinese tea and bonsai
   wall(0xd6b387)
   shelf(99,107,561);shelf(180);shelf(259)
   for(const x of [112,149,194,245,290,343,389,439,486,526])turn(x,35,x+35,99,27+x%14,disc)
   turn(13,150,89,180,29,bowl)
   for(const x of [125,205,264,315,376,429,483])turn(x,150,x+43,180,31,pot)
   for(const x of [25,57,89,122,159,189,218,250,288,329,363,394,428,474])turn(x,232,x+28,259,22+x%23,bowl)
   turn(528,185,568,259,30,jar)
   break
  }
  default: throw Error('Unknown shop elevation '+index)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 return geometry
}
