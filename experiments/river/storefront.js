import {stockRoom,lpSize,jackets,monitors} from './stock.js'
import {terrace} from './terrace.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// One tenant per seven-metre bay. The trade follows the furniture city.js already
// puts behind the glass. `door` is the end pane holding the entrance.
const tenants=[
 {z:21,stock:13,name:'花と茶',latin:'HANA TO CHA',line:'中国茶・茶菓子',trade:'tea',hours:'11 – 18',rest:'火',door:1,paint:0x39453a,sign:'round'},
 {z:14,stock:11,name:'土の音',latin:'TSUCHINOTO',line:'日々の器',trade:'pottery',hours:'11 – 19',rest:'水',door:1,paint:0x5a4a3e,sign:'plate'},
 {z:7,stock:12,name:'雨音',latin:'AMAOTO',line:'甘味と抹茶',trade:'sweets',hours:'10 – 18',rest:'木',door:-1,paint:0x54402f,sign:'tall',noren:'#6f7f62'},
 {z:0,stock:8,name:'みなも食堂',latin:'MINAMO KITCHEN',line:'朝ごはん・定食',trade:'dining',hours:'7 – 21',rest:'月',door:1,paint:0x2f4b52,sign:'plate',menu:['焼魚定食  1,100','だし巻き   850','朝のお粥   780','季節の小鉢  420']},
 {z:-7,name:'水際珈琲',latin:'MIGIWA COFFEE',line:'自家焙煎',trade:'coffee',hours:'7 – 19',rest:'無休',door:-1,paint:0x2b3835,sign:'round',menu:['本日の珈琲  520','水出し    600','カフェラテ  620','豆 100g   980']},
 {z:-14,stock:0,name:'頁舎',latin:'PAGE HOUSE',line:'本と読書室',trade:'books',hours:'10 – 20',rest:'火',door:-1,paint:0x2c4150,sign:'tall'},
 {z:-21,stock:1,name:'しずく',latin:'SHIZUKU GELATO',line:'氷菓',trade:'gelato',hours:'11 – 20',rest:'無休',door:1,paint:0x8c5a4b,sign:'round',awning:0x9db3ac,menu:['ミルクと塩  480','焙じ茶    520','柚子     500','ピスタチオ  580']},
 {z:-28,stock:2,name:'灯',latin:'TOMOSHIBI',line:'葡萄酒と小皿',trade:'wine',hours:'15 – 23',rest:'日',door:1,paint:0x4b2a2b,sign:'tall'},
 {z:-35,stock:4,name:'茶寮 翠',latin:'SUI TEA ROOM',line:'煎茶・抹茶・焙じ茶',trade:'tea',hours:'10 – 18',rest:'水',door:-1,paint:0x47392c,sign:'plate',noren:'#36533f'},
 {z:-42,stock:7,name:'草木舎',latin:'SOMOKUSHA',line:'切花と鉢植え',trade:'flowers',hours:'9 – 18',rest:'木',door:1,paint:0x3c5141,sign:'round'},
 {z:-49,stock:3,name:'余韻',latin:'YOIN RECORDS',line:'音盤と珈琲',trade:'records',hours:'12 – 22',rest:'月',door:-1,paint:0x33343a,sign:'plate'},
 {z:-56,name:'麦と窯',latin:'MUGI TO KAMA',line:'薪窯のパン',trade:'bakery',hours:'7 – 売切',rest:'月',door:-1,paint:0x6d4a2f,sign:'plate',awning:0xa65f3d,menu:['田舎パン   680','クロワッサン 320','あんバター  380','食パン    540']},
 {z:-63,stock:10,name:'川瀬',latin:'KAWASE SOBA',line:'手打ち蕎麦',trade:'noodles',hours:'11 – 15',rest:'水',door:-1,paint:0x3f3026,sign:'tall',noren:'#283c56',lantern:true},
 {z:-70,stock:5,name:'水月',latin:'SUIGETSU',line:'陶と硝子',trade:'pottery',hours:'11 – 18',rest:'火',door:1,paint:0x46545a,sign:'round'},
 {z:-77,stock:6,name:'汀',latin:'MIGIWA RAMEN',line:'湯麺',trade:'noodles',hours:'11 – 22',rest:'無休',door:1,paint:0x58302a,sign:'tall',noren:'#8c3d2c',lantern:true},
 {z:-84,stock:9,name:'朝凪',latin:'ASANAGI',line:'洋食',trade:'dining',hours:'8 – 20',rest:'木',door:1,paint:0x344a54,sign:'plate'}
]
export const paleInterior=z=>z===-21||z===-70
const serif='"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif'
// The only freestanding objects on the shop side of the arcade.
export const herbPots=[7.2,-3.41,-11.99,-19.72,-27.32,-38.65,-52.03,-60.4,-71.3]
const menuBoards=tenants.filter(t=>t.menu).map(t=>t.z+t.door*1.575)
export function clearOfShops(x,z){
 if(x>7.16 && menuBoards.some(t=>Math.abs(t-z)<.58))return false
 return x<5.68||herbPots.every(t=>Math.hypot(x-6.38,z-t)>.655)
}

const sans='"Avenir Next","Helvetica Neue",Arial,sans-serif'
const css=hex=>'#'+hex.toString(16).padStart(6,'0')

// Pixel rectangles inside each tenant's 512 x 1024 section of the print sheet.
const region={
 fascia:[0,0,512,80],sign:[0,88,240,400],round:[0,88,240,240],plate:[0,88,240,187],tall:[0,88,160,400],
 menu:[256,88,256,344],noren:[256,88,256,104],open:[256,436,192,58],
 window:[0,496,512,330],hours:[0,832,250,190],card:[256,832,190,190]
}
function sheet(){
 const canvas=document.createElement('canvas')
 canvas.width=4096;canvas.height=2048
 const c=canvas.getContext('2d')
 // Almost clear cream keeps filtered lettering free of dark fringes.
 c.fillStyle='rgba(255,255,255,.012)'
 c.fillRect(0,0,4096,2048)
 const cream='#fff3dc'
 function text(s,x,y,size,{face=serif,weight=500,color=cream,align='left',track=0,fit=0}={}){
  c.fillStyle=color
  c.textAlign=align
  c.font=`${weight} ${size}px ${face}`
  if('letterSpacing' in c)c.letterSpacing=track+'px'
  if(fit)c.fillText(s,x,y,fit)
  else c.fillText(s,x,y)
 }
 function fill(name,color){
  c.fillStyle=color
  c.fillRect(...region[name])
 }
 tenants.forEach((shop,i)=>{
  c.save()
  c.translate(i%8*512,Math.floor(i/8)*1024)
  const ink=css(shop.paint)
  // Lettering above the entrance, sized to read from the opposite rail.
  text(shop.name,6,58,52,{weight:600,track:7})
  const end=24+[...shop.name].length*59
  text(shop.latin,end,54,23,{face:sans,track:4,fit:500-end})

  const pale=['books','gelato','sweets','bakery','flowers'].includes(shop.trade)
  const paper=pale?'#eee2ca':ink,mark=pale?ink:cream
  fill('sign',paper)
  if(shop.sign==='tall'){
   const letters=[...shop.name],size=Math.min(96,270/letters.length)
   letters.forEach((s,j)=>text(s,80,88+(290-size*letters.length*1.08)/2+size*(.92+j*1.08),size,{align:'center',color:mark,weight:600}))
   c.fillStyle=mark;c.fillRect(60,392,40,2)
   text(shop.line,80,424,19,{align:'center',color:mark,fit:142})
   text(shop.hours,80,456,18,{face:sans,align:'center',color:mark})
  }else{
   const [,top,w,h]=region[shop.sign],middle=top+h/2
   c.strokeStyle=mark;c.lineWidth=2
   if(shop.sign==='round'){c.beginPath();c.arc(w/2,middle,108,0,Math.PI*2);c.stroke()}
   else c.strokeRect(9,top+9,w-18,h-18)
   text(shop.name,w/2,middle+11,Math.min(62,178/[...shop.name].length),{align:'center',color:mark,weight:600})
   text(shop.latin,w/2,middle+43,14,{face:sans,align:'center',color:mark,track:1,fit:164})
   text(shop.line,w/2,middle-46,16,{align:'center',color:mark,fit:142})
  }

  if(shop.noren){
   fill('noren',shop.noren)
   const letters=[...shop.name.replace(' ','')]
   letters.forEach((s,j)=>text(s,256+256*(j+.5)/letters.length,164,62,{align:'center',weight:600}))
  }else if(shop.menu){
   fill('menu','#26302c')
   text('本日の品',276,130,27)
   text(shop.latin,492,128,11,{face:sans,align:'right',fit:100})
   c.fillStyle='#d7a66a';c.fillRect(276,146,216,2)
   shop.menu.forEach((row,j)=>{
    const [label,price]=row.trim().split(/\s+(?=[\d,]+$)/)
    text(label,276,192+j*46,22,{fit:142})
    text(price,492,192+j*46,19,{face:sans,align:'right'})
   })
   text('どうぞ、ごゆっくり',384,400,18,{align:'center',color:'#e3bb80'})
  }
  fill('open','#e5d3ae')
  text('営業中',268,474,27,{color:'#49301e',weight:600})
  text('OPEN',438,472,18,{face:sans,color:'#49301e',align:'right',track:1})

  // The pale veneer behind the gelato and pottery windows needs dark vinyl.
  const paleRoom=paleInterior(shop.z)
  const vinyl=paleRoom?'#123932':cream
  if(shop.trade!=='coffee'&&shop.trade!=='bakery'){
   c.fillStyle=paleRoom?'#f8efdd':ink
   c.beginPath()
   c.roundRect(0,496,512,330,shop.sign==='round'?155:16)
   c.fill()
   c.strokeStyle=vinyl;c.lineWidth=2
   c.beginPath()
   c.roundRect(11,507,490,308,shop.sign==='round'?145:12)
   c.stroke()
  }
  const label={color:vinyl,align:'center',weight:paleRoom?600:500}
  text(shop.name,256,610,Math.min(92,430/[...shop.name].length),{...label,track:4})
  text(shop.latin,256,656,24,{...label,face:sans,track:5,fit:430})
  c.fillStyle=vinyl;c.fillRect(232,684,48,2)
  text(shop.line,256,724,26,{...label,track:2})
  text(shop.hours,256,768,paleRoom?27:21,{...label,face:sans,track:2})
  if(paleRoom)fill('hours','rgba(246,241,222,.86)')
  text('営業時間',10,862,19,{color:vinyl})
  text(shop.hours,10,900,31,{color:vinyl,face:sans,fit:228})
  text(shop.rest==='無休'?'年中無休':'定休日　'+shop.rest+'曜',10,940,20,{color:vinyl})
  text('水庭区 '+(i+1)+'番館',10,978,17,{color:vinyl})

  // Book jackets, record sleeves and boxed goods share a set of quiet graphics.
  const palettes=[['#ead6b0','#b95f3d','#31505c'],['#243f4a','#dfb166','#e9dfcb'],['#b86c50','#f1dfbc','#3d4d42'],['#dedbc9','#5c7668','#c78545']]
  const [ground,a,b]=palettes[i%4]
  fill('card',ground)
  c.save()
  c.beginPath();c.rect(...region.card);c.clip()
  c.fillStyle=a;c.beginPath();c.arc(365,912,48,0,Math.PI*2);c.fill()
  c.strokeStyle=b;c.lineWidth=5
  for(let j=0;j<5;j++){
   c.beginPath()
   for(let k=0;k<=190;k+=5)c.lineTo(256+k,932+j*13+9*Math.sin(k*.035+i+j*.35))
   c.stroke()
  }
  c.restore()
  text(shop.trade==='records'?'余韻':'水辺',270,862,21,{color:b,weight:600})
  c.restore()
 })
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=8
 return map
}

// Batch the bespoke details by material across all sixteen shops. Common joinery is
// sent to the parent's existing wood and steel batches.
export function storefronts(shapes,put,{wood,steel,loader}){
 const bins={shopGoods:[],shopGlaze:[],shopBrass:[],shopGlow:[],shopPrint:[],niche:[]}
 const pose=new T.Object3D(),tint=new T.Color()
 const box=new T.BoxGeometry(),rod=new T.CylinderGeometry(.5,.5,1,12),ball=new T.SphereGeometry(.5,14,10)
 // Petals and stems are only centimetres across.
 const bead=new T.SphereGeometry(.5,6,4),chip=new T.OctahedronGeometry(.5),stem=new T.CylinderGeometry(.5,.5,1,5)
 const ring=new T.TorusGeometry(.5,.07,6,20),cone=new T.ConeGeometry(.5,1,12)
 const lathe=points=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),20)
 const bowl=lathe([[0,0],[.23,0],[.24,.07],[.4,.23],[.5,.5],[.47,.5],[.36,.25],[0,.12]])
 const plate=lathe([[0,0],[.3,0],[.5,.09],[.49,.12],[.29,.04],[0,.04]])
 const cup=lathe([[0,0],[.34,0],[.45,.12],[.5,1],[.45,1],[.4,.16],[0,.12]])
 const body=lathe([[0,0],[.3,0],[.47,.18],[.5,.42],[.4,.7],[.2,.82],[0,.84]])
 const bottle=lathe([[0,0],[.48,0],[.5,.03],[.5,.58],[.43,.68],[.18,.76],[.16,.96],[.19,.97],[.19,1],[0,1]])
 const vases=[
  body,
  lathe([[0,0],[.25,0],[.47,.25],[.5,.48],[.3,.72],[.15,.8],[.17,1],[.12,1],[0,.8]]),
  lathe([[0,0],[.3,0],[.34,.4],[.5,.94],[.48,1],[.42,.96],[0,.4]]),
  lathe([[0,0],[.42,0],[.5,.1],[.46,.7],[.26,.86],[.28,1],[.22,1],[0,.82]])
 ]
 const spout=new T.TubeGeometry(new T.CatmullRomCurve3([
  new T.Vector3(0,0,0),new T.Vector3(0,.18,.42),new T.Vector3(0,.72,.58),new T.Vector3(0,1,1)]),12,.09,7)
 // Taper and fold the dough around a crescent. Broad fluting survives
 // a walk past the bakery without a separate texture on each pastry.
 const croissant=new T.TorusGeometry(.405,1,10,48,Math.PI*1.13)
 const pos=croissant.attributes.position
 for(let i=0;i<pos.count;i++){
  const u=(i%49)/48,a=u*Math.PI*1.13
  const b=Math.floor(i/49)*Math.PI/5
  const k=.052+.208*Math.pow(Math.sin(u*Math.PI),1.44)
  const r=k*(1+.1*Math.cos(54*u+1.1*Math.sin(b)))
  const d=.405+r*Math.cos(b)
  pos.setXYZ(i,d*Math.cos(a),d*Math.sin(a),r*.87*Math.sin(b))
 }
 croissant.computeVertexNormals()

 function add(bin,shape,color,x,y,z,w=1,h=w,d=w,ry=0,rz=0,rx=0){
  pose.position.set(x,y,z)
  pose.scale.set(w,h,d)
  pose.rotation.set(rx,ry,rz,'YXZ')
  pose.updateMatrix()
  // No high-resolution spheres for rivets, fruit and small knobs.
  if(shape===ball&&Math.max(w,h,d)<.061)shape=bead
  const g=shape.index?shape.toNonIndexed():shape.clone()
  g.applyMatrix4(pose.matrix)
  const n=g.attributes.position.count,values=new Float32Array(n*3)
  tint.set(color)
  for(let i=0;i<n;i++)tint.toArray(values,i*3)
  // Bake a soft window key into the small wares. The shadow map covers
  // the whole street and cannot resolve the curvature of a 7 cm cup.
  if(x>7.96 && x<8.36 && y<1.6 && (bin==='shopGoods'||bin==='shopGlaze')){
   const {normal,position}=g.attributes
   for(let j=0;j<n;j++){
    const key=Math.max(0,-.71*normal.getX(j)+.57*normal.getY(j)-.41*normal.getZ(j))
    const bounce=T.MathUtils.smoothstep(.66,.744,position.getY(j))
    const shade=(.45+1.01*key)*(.62+.38*bounce)
    values[3*j]*=shade*1.13
    values[3*j+1]*=shade*1.04
    values[3*j+2]*=shade
   }
  }
  g.setAttribute('color',new T.BufferAttribute(values,3))
  bins[bin].push(g)
  return g
 }
 const goods=(...a)=>add('shopGoods',...a),glaze=(...a)=>add('shopGlaze',...a)
 const brass=(shape,...a)=>add('shopBrass',shape,0xa9824f,...a)
 const glow=(shape,...a)=>add('shopGlow',shape,0xffc477,...a)

 function print(shape,i,name,x,y,z,w,h,ry=-Math.PI/2,rz=0,rx=0){
  const g=add('shopPrint',shape,0xffffff,x,y,z,w,h,1,ry,rz,rx)
  const [left,top,wide,tall]=region[name],uv=g.attributes.uv
  for(let k=0;k<uv.count;k++)uv.setXY(k,
   (i%8*512+left+uv.getX(k)*wide)/4096,
   1-(Math.floor(i/8)*1024+top+(1-uv.getY(k))*tall)/2048)
 }
 const card=new T.PlaneGeometry(),disc=new T.CircleGeometry(.5,40)

 function books(x,y,z,count,seed=0){
  const cloth=[0x324c57,0xb56e49,0xe2d0a9,0x65744f,0x7b3f38,0xc59b50]
  let t=z
  for(let k=0;k<count;k++){
   const w=.022+(k*7+seed)%4*.007,h=.205+(k*5+seed)%5*.017
   goods(box,cloth[(k*k+seed+k)%6],x,y+h/2,t+w/2,.155,h,w,0,0,k===count-1?-.09:0)
   goods(box,0xe9dab7,x-.079,y+h*.74,t+w/2,.002,h*.1,w*.72)
   t+=w+.003
  }
 }
 // A jacket standing face out on a small brass easel.
 function cover(i,x,y,z,w=.23,h=.3){
  goods(box,0xe9dfcb,x,y+h/2+.015,z,.022,h,w,0,-.17)
  print(card,i,'card',x-.0135,y+h/2+.015,z,w*.97,h*.97,-Math.PI/2,0,-.17)
  for(const s of [-.28,.28])brass(box,x-.01,y+.01,z+w*s,.12,.012,.01)
 }
 function teapot(x,y,z,size,color,dir=1){
  glaze(body,color,x,y,z,size,size*.82,size)
  glaze(ball,color,x,y+size*.735,z,size*.14)
  glaze(spout,color,x,y+size*.25,z+dir*size*.37,size,size*.47,size*dir*.45)
  // Overhead bamboo handle.
  goods(ring,0xb58750,x,y+size*.68,z,size*.83,size*.95,size*.6,Math.PI/2)
 }
 function loaf(x,y,z,w,d,tone=0xb97840){
  goods(ball,tone,x,y+w*.29,z,w,w*.65,d)
  for(let k=-1;k<=1;k++)goods(box,0xf0cf98,x-.01,y+w*.6,z+k*d*.2,w*.5,.012,.018,.5)
 }
 function pastry(x,y,z,s=.13,turn=0){
  goods(croissant,0xbe7631,x,y+s*.2,z,s,s,s,turn,0,Math.PI/2)
 }
 function tray(x,y,z,d){goods(box,0xb98b59,x,y+.011,z,.27,.022,d)}

 // Reuse the outdoor contact-shadow batch for the display ledges.
 const shadows=[]
 function contact(x,y,z,w,d){
  shadows.push(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2).translate(x,y+.001,z))
 }
 const scoop=new T.SphereGeometry(.5,10,7)
 const surface=scoop.attributes.position
 for(let i=0;i<surface.count;i++){
  const x=surface.getX(i),y=surface.getY(i),z=surface.getZ(i)
  const r=1+.059*Math.cos(31*x+6*y)*Math.sin(z*21+y*56)
  surface.setXYZ(i,x*r,y*r,z*r)
 }
 scoop.computeVertexNormals()
 const displays={
  books(i,y,z){
   books(8.16,y,z-.69,11,i)
   cover(i,8.1,y,z-.16)
   cover((i+3)%16,8.1,y,z+.14,.21,.28)
   for(let k=0;k<5;k++)goods(box,[0xd8c6a2,0x7a4437,0x3d5862][k%3],8.13,y+.017+k*.034,z+.48,.19,.031,.27,.08*k)
   // Reading glasses left on the top volume.
   for(const s of [-.033,.033])brass(ring,8.09,y+.181,z+.48+s,.056,.056,.04,0,0,Math.PI/2)
  },
  pottery(i,y,z,n){
   const clay=[0xe5dac3,0x6f8a8b,0xa66a48,0x36494b,0xc1a987]
   for(let k=0;k<5;k++){
    const s=.15+(k*3+n+i)%4*.025
    contact(8.15+.04*(k%2),y,z-.61+k*.25,s*1.24,s*1.45)
    glaze(vases[(k+n)%4],clay[(k+n+i)%5],8.15+.04*(k%2),y,z-.61+k*.25,s,s*(1.3+(k+n)%3*.32),s)
   }
   for(let k=0;k<4;k++)glaze(bowl,clay[(n+i)%5],8.12,y+k*.033,z+.63,.18,.16,.18)
   glaze(plate,clay[(n+2)%5],8.25,y+.15,z+.18,.28,.28,.28,0,Math.PI/2)
  },
  tea(i,y,z,n){
   tray(8.12,y,z-.34,.65)
   teapot(8.14,y+.022,z-.42,.2,n%2?0x79634c:0x3a5048)
   for(const s of [-.15,-.03])glaze(cup,0xe5decb,8.07,y+.022,z+s,.073,.075,.073)
   for(let k=0;k<4;k++){
    const t=z+.22+k*.13,h=k%2?.15:.2
    goods(rod,[0x405b48,0xc8a35e,0x874b37,0xd9ccb0][k],8.17,y+h/2,t,.105,h,.105)
    goods(rod,0xe9dfc9,8.17,y+h*.5,t,.107,h*.4,.107)
    brass(rod,8.17,y+h+.004,t,.107,.012,.107)
   }
   // Bamboo whisk drying on its stand.
   glaze(vases[3],0xd8ceba,8.07,y,z+.17,.065,.05,.065)
   goods(cone,0xcfaa6a,8.07,y+.085,z+.17,.066,.09,.066,0,Math.PI)
  },
  sweets(i,y,z){
   for(let j=0;j<3;j++){
    const t=z-.5+j*.46,h=.06+.055*(j%2)
    glaze(rod,0x43352c,8.13,y+h/2,t,.05,h,.05)
    glaze(plate,0x3b302b,8.13,y+h,t,.29,.24,.29)
    for(let k=0;k<5;k++){
     const a=k*Math.PI*.4
     goods(ball,[0xe8b5ad,0xf0e7d2,0xa4ab72][j],8.13+.07*Math.cos(a),y+h+.035,t+.07*Math.sin(a),.066,.054,.066)
    }
    goods(ball,[0xf0e7d2,0xa4ab72,0xe8b5ad][j],8.13,y+h+.064,t,.066,.054,.066)
   }
  },
  dining(i,y,z,n){
   tray(8.13,y,z-.33,.54)
   glaze(bowl,0x7c3e30,8.12,y+.022,z-.49,.15,.17,.15)
   glaze(plate,0xe8dfca,8.12,y+.022,z-.25,.24,.2,.24)
   goods(ball,0xe2b34b,8.12,y+.058,z-.25,.1,.055,.17)
   goods(box,0x5a7445,8.17,y+.05,z-.17,.04,.025,.06,.6)
   for(const s of [0,.013])goods(box,0x4e3022,8.012+s,y+.028,z-.33,.006,.006,.22)
   for(let k=0;k<3;k++)glaze(bottle,[0x53653c,0xb88b42,0x374a3d][k],8.18,y,z+.12+k*.11,.073,.25+k*.025,.073)
   glaze(bowl,0x52777d,8.12,y,z+.59,.24,.24,.24)
   for(let k=0;k<4;k++)goods(ball,n%2?0xc9542f:0xe3b844,8.12+.047*Math.cos(k*1.8),y+.115+.015*k,z+.59+.047*Math.sin(k*1.8),.078,.071,.087)
  },
  wine(i,y,z,n){
   for(let k=0;k<6;k++){
    const t=z-.65+k*.115,h=.29+.015*(k%3)
    contact(8.17,y,t,.156,.14)
    glaze(bottle,[0x263b2c,0x471f27,0x796236][(k+n)%3],8.17,y,t,.081,h,.081)
    goods(rod,[0xf1e5c8,0xb78954,0xebe1d0][(k+n)%3],8.17,y+h*.35,t,.084,h*.29,.084)
    brass(box,8.127,y+h*.43,t,.003,.003,.048)
    goods(box,0x522119,8.127,y+h*.36,t,.003,.023,.021,.14*k)
    for(const dy of [.258,.285])goods(box,0x423128,8.127,y+h*dy,t,.003,.003,.037)
    goods(rod,[0x8b3e36,0xb38b45][k%2],8.17,y+h*.94,t,.034,h*.13,.034)
   }
   for(let k=0;k<3;k++){
    goods(box,0xa67c4b,8.13,y+.04+k*.095,z+.41,.22,.012,.48)
    for(let j=0;j<4;j++)if(k<2)glaze(rod,0x263b2c,8.09,y+.083+k*.095,z+.24+j*.11,.074,.2,.074,0,Math.PI/2)
   }
   for(const s of [-.24,.24])goods(box,0xa67c4b,8.13,y+.12,z+.41+s,.22,.24,.014)
  },
  gelato(i,y,z,n){
   const flavour=[0xf2e7cf,0xb07a50,0xe9c95f,0x9cad77,0xd88c83,0x70463a]
   put(wood,8.14,y+.17,z,.16,.022,1.2)
   brass(box,8.057,y+.17,z,.006,.006,1.19)
   for(const s of [-.57,.57])goods(box,0xe9ddc6,8.14,y+.08,z+s,.14,.16,.022)
   for(let k=0;k<6;k++){
    const t=z-.47+k*.19
    goods(cone,0xc98f4b,8.14,y+.145,t,.077,.17,.077,0,Math.PI)
    contact(8.14,y+.181,t,.11,.11)
    goods(scoop,flavour[(k+n)%6],8.14,y+.25,t,.109,.1,.108,k)
    for(let j=0;j<3;j++)goods(bead,flavour[(k+n)%6],8.111,y+.223+.004*Math.sin(k+j),t+(j-1)*.021,.04,.025,.034)
    for(let j=0;j<5;j++)goods(chip,k%2?0x75502c:0xc28b4b,8.094,y+.262+.013*Math.sin(k+j*4),t+(j-2)*.012,.009,.007,.008)

    if(k%2)goods(scoop,flavour[(k+n+2)%6],8.14,y+.33,t+.007,.087)
   }
  },
  records(i,y,z,n,prints){
   // Reuse the listening room atlas and its clipped draw range at the window.
   function printFace([l,t,r,b],x,h,q,w,height,angle=-Math.PI/2){
    const face=new T.PlaneGeometry(w,height)
    const {uv}=face.attributes
    const index=tenants[i].stock
    for(let k=0;k<uv.count;k++)uv.setXY(k,
     (index%2*576+l+(r-l)*uv.getX(k))/1152,
     1-(Math.floor(index/2)*288+t+(b-t)*(1-uv.getY(k)))/2016)
    face.setAttribute('color',new T.Float32BufferAttribute([1,.96,.88,1,.96,.88,.72,.66,.58,.72,.66,.58],3))
    prints.push(face.rotateY(angle).translate(x,h,q))
   }
   if(n===1){
    for(const [k,art] of jackets.entries()){
     const q=z+(k-1)*.44,h=y+.02+lpSize/2
     goods(box,0xd8c6ab,8.12,h,q,.007,lpSize,lpSize)
     printFace(art,8.116,h,q,lpSize-.004,lpSize-.004)
     put(wood,8.14,y+.01,q,.13,.02,.25)
     brass(box,8.108,y+.023,q,.009,.012,.24)
    }
    return
   }

   // One matched pair faces the seats (+X), toed in towards the middle pane.
   const side=n===0?-1:1,angle=side*.32
   const q=z+side*.54,c=Math.cos(angle),s=Math.sin(angle)
   const xAt=d=>8.14+d*c,zAt=d=>q-d*s
   const walnut=(d,h,w,height,span)=>put(wood,xAt(d),y+h,zAt(d),w,height,span,0,'box',angle)
   contact(8.14,y,q,.31,.34)
   walnut(0,.012,.195,.024,.172)
   walnut(0,.194,.232,.34,.2)
   printFace(monitors[n/2],xAt(.117),y+.194,zAt(.117),.198,.338,Math.PI/2+angle)
   const panel=(d,h,w,height,span,color)=>goods(box,color,xAt(d),y+h,zAt(d),w,height,span,angle)
   panel(-.117,.194,.004,.317,.178,0x36251d)
   walnut(-.12,.194,.004,.31,.171)
   // Rear port, inset terminal plate and binding posts on the street side.
   for(const [d,dia,color] of [[-.124,.061,0x594137],[-.127,.05,0x191715]])
    glaze(rod,color,xAt(d),y+.282,zAt(d),dia,.004,dia,angle,Math.PI/2)
   glaze(ring,0x433a32,xAt(-.128),y+.282,zAt(-.128),.053,.053,.039,angle-Math.PI/2)
   for(const v of [-.073,.073])for(const h of [.053,.335])
    brass(rod,xAt(-.123)+s*v,y+h,zAt(-.123)+c*v,.006,.002,.006,angle,Math.PI/2)
   panel(-.124,.104,.005,.071,.099,0x252325)
   for(const v of [-.022,.022]){
    const x=xAt(-.132)+s*v,t=zAt(-.132)+c*v
    goods(rod,v<0?0x131212:0x903b25,x,y+.103,t,.019,.013,.019,angle,Math.PI/2)
    brass(rod,x-.008*c,y+.103,t+.008*s,.01,.007,.01,angle,Math.PI/2)
   }
   // The tops of the jackets are visible from the pavement. Give each a
   // separate edge, with a continuous strip of cover art across the spines.
   const paper=[0xc7ae8c,0x514539,0x925538,0x313235,0xe1cbae,0x686257,0x957959]
   const runs=[[7,41],[107,142],[435,468],[524,561]]
   const start=z-side*.275-.224
   for(let k=0;k<56;k++){
    const [a,b]=runs[(Math.floor(k/14)+n)%4]
    const u=a+(b-a)*(k%14)/14
    const t=start+(k+.5)*.008,x=8.14+.004*Math.sin(37*k+n)
    const size=lpSize-.003+.002*Math.sin(11*k)
    const edge=paper[(k*17+Math.floor(k*k/5)+n)%paper.length]
    goods(box,edge,x,y+size/2,t,size,size,.0078)
    printFace([u,13,u+(b-a)/14,90],x-size/2-.001,y+size/2,t,.0079,size)
   }
   for(const t of [start-.008,start+.456])put(wood,8.14,y+.138,t,.292,.276,.015)
   cover(i+n,8.13,y,z+side*.187,lpSize,lpSize)
  },
  noodles(i,y,z,n){
   const ramen=tenants[i].stock===6
   for(let j=0;j<2;j++){
    const t=z-.45+j*.49,phase=n+j*2
    tray(8.13,y,t,.39)
    contact(8.14,y+.022,t,.19,.19)
    glaze(bowl,j?0x823a2a:0x334c5b,8.14,y+.022,t,.25,.22,.25)
    glaze(rod,ramen?0xa96628:0x5e3321,8.14,y+.108,t,.205,.007,.205)
    // Wavy strands break the silhouette of the broth; one curve per bowl.
    const strand=[]
    for(let k=0;k<=88;k++){
     const a=.46*k+phase,r=.085-.00076*k+.008*Math.sin(3*a+phase)
     strand.push(new T.Vector3(8.14+r*Math.cos(a),y+.113+.003*Math.sin(4*a),t+.91*r*Math.sin(a)))
    }
    const noodles=new T.TubeGeometry(new T.CatmullRomCurve3(strand),96,.0024,4)
    goods(noodles,ramen?0xe3bb73:0xb79d79,0,0,0)
    if(ramen){
     glaze(rod,0xb36543,8.17,y+.114,t-.04,.083,.009,.083)
     glaze(rod,0xe1b18a,8.17,y+.12,t-.04,.071,.004,.071)
     goods(box,0x263921,8.219,y+.142,t-.015,.004,.08,.072,.15,-.28)
     glaze(ball,0xf4dfb0,8.166,y+.122,t+.045,.062,.032,.051)
     glaze(ball,0xe08824,8.159,y+.136,t+.045,.035,.014,.032)
    }else{
     for(let k=0;k<3;k++)goods(box,0x2e341f,8.142,y+.118+k*.002,t+.008*k,.071,.002,.006,.37*k)
    }
    for(let k=0;k<11;k++){
     const a=k*2.4+phase
     goods(chip,k%2?0x65812d:0xa6b643,8.107+.019*Math.cos(a),y+.119+.003*(k%3),t+.026*Math.sin(a),.013,.009,.018,a)
    }
    for(const s of [0,.014])goods(box,0x4b2b1d,8.013+s,y+.028,t,.006,.006,.23)
   }
   glaze(vases[1],0xd9cfba,8.17,y,z+.42,.11,.19,.11)
   for(const s of [.52,.6])glaze(cup,0xd9cfba,8.11,y,z+s,.054,.047,.054)
  },
  flowers(i,y,z,n){
   const petals=[0xeadfc6,0xd88a70,0xe1b952,0x9988ad]
   for(let j=0;j<4;j++){
    const t=z-.54+j*.36
    glaze(vases[2],[0x71807b,0xa6785d,0xd3c8b1][(j+n)%3],8.16,y,t,.2,.25,.2)
    contact(8.16,y,t,.23,.23)
    for(let k=0;k<9;k++){
     const a=k*2.4,r=.025+.012*k,h=.38+.17*Math.abs(Math.sin(k*2+j))
     const x=8.16+Math.cos(a)*r,q=t+Math.sin(a)*r
     const stalk=goods(stem,0x586e3b,x,y+h/2+.06,q,.008,h,.008)
     const p=stalk.attributes.position
     for(let u=0;u<p.count;u++)if(p.getY(u)<y+.09){
      p.setX(u,p.getX(u)+8.16-x)
      p.setZ(u,p.getZ(u)+t-q)
     }
     goods(bead,0x657b45,x+.018,y+h*.86,q,.094,.014,.042,a,.61)
     for(let p=0;p<5;p++){
      const b=p*Math.PI*.4
      goods(bead,petals[(j+n)%4],x+.022*Math.cos(b),y+h+.065,q+.022*Math.sin(b),.036,.023,.036)
     }
     goods(bead,0xb58a3c,x,y+h+.072,q,.023)
    }
   }
  }
 }

 const stock=loader.load(new URL('./niches.webp',import.meta.url).href)
 stock.colorSpace=T.SRGBColorSpace
 stock.anisotropy=4
 const shelves=[]
 let offset=0
 function niche({trade,z,door,paint,stock:index},prints){
  const pale=paleInterior(z)
  const center=z-.26*door
  const w=trade==='books'?4.52:trade==='tea'?3.64:4.08
  const h=w*.5,base=trade==='books'?.68:.86
  const trim=pale?0xd8bf98:wood
  const geometry=stockRoom(index,center,w,base)
  const start=offset
  for(const part of [geometry,...prints]){
   bins.niche.push(part)
   offset+=part.index.count
  }
  shelves.push({z,start,end:offset})
  for(const side of [-1,1]){
   const t=center+side*(w/2+.045)
   put(trim,10.475,base+h/2,t,.44,h+.13,.09)
   brass(box,10.244,base+h/2,t,.013,h+.08,.019)
  }
  put(trim,10.47,base+h+.045,center,.46,.09,w+.22)
  glow(box,10.31,base+h-.008,center,.04,.012,w-.08)
  // The cupboard stops at the underside of the sill. Otherwise both
  // top faces compete through the window as the viewer walks past.
  const sill=.072, cabinet=base-sill
  goods(box,paint,10.49,cabinet/2,center,.36,cabinet,w+.16)
  put(trim,10.445,base-sill/2,center,.53,sill,w+.26)
  for(let j=1;j<6;j++){
   const t=center+w*(j/6-.5)
   goods(box,0x201b17,10.303,base*.47,t,.018,base*.81,.015)
   brass(box,10.292,base*.79,t-.08,.034,.018,.102)
  }
  if(trade==='records'||trade==='gelato'){
   const t=z+.1
   goods(box,paint,9.4,.44,t,.64,.87,1.79)
   put(trim,9.4,.9,t,.74,.064,1.87)
   for(let j=0;j<19;j++)put(trim,9.064,.45,t-.83+j*.092,.047,.775,.027)
   brass(box,9.038,.83,t,.015,.019,1.74)
   if(trade==='records'){
    const sleeves=[0x7a4934,0xb8976e,0x473c34,0x38504c,0xd6bea1]
    for(let j=0;j<4;j++){
     const q=t-.63+j*.42
     put(wood,9.39,1.025,q,.48,.18,.39)
     for(let k=0;k<22;k++)goods(box,sleeves[(k+j)%5],9.26+k*.015,1.108,q,.014,lpSize,lpSize,0,-.17)
     cover(j+1,9.21,.939,q,lpSize,lpSize)
    }
   }else{
    for(let j=0;j<3;j++){
     const q=t-.55+j*.55
     // Insulated tubs with a rolled rim and a freshly churned surface.
     glaze(rod,0x516569,9.37,.968,q,.39,.08,.39)
     brass(rod,9.37,1.009,q,.405,.015,.405)
     const ice=[0x9cad77,0xf2e7cf,0xb07a50][j]
     for(let k=-1;k<=1;k++)goods(scoop,ice,9.37,1.021,q+.092*k,.32-Math.abs(k)*.066,.09,.15,k*.21)
     goods(box,0x382d29,9.12,.981,q,.018,.098,.14)
     brass(box,9.107,.995,q,.01,.009,.081)
    }
   }
  }
 }
 // Only submit the contiguous run of cabinets visible through the windows.
 // Viewed from the path, a ray reaches the party wall within 5.8 m along
 // the street for 2.3 m of depth. Round up and include the whole next bay.
 // The pavement and water cameras share the walker's horizontal location.
 const clipStock=({x,z})=>{
  const range=9+3*Math.max(0,8-x)
  let start=offset,end=0
  for(const bay of shelves)if(Math.abs(z-bay.z)<range){
   start=Math.min(start,bay.start)
   end=bay.end
  }
  shapes.niche.setDrawRange(start,Math.max(0,end-start))
 }
 const surfaces=loader.load(new URL('./cabinet.webp',import.meta.url).href)
 surfaces.colorSpace=T.SRGBColorSpace
 surfaces.anisotropy=4
 const inset=new T.MeshBasicMaterial({map:stock,vertexColors:true})
 inset.onBeforeCompile=s=>{
  s.uniforms.surfaces={value:surfaces}
  s.fragmentShader='uniform sampler2D surfaces;\n'+s.fragmentShader
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   vec2 coord=abs(vMapUv);
   vec2 dx=dFdx(coord),dy=dFdy(coord);
   if(vMapUv.x>=0.) diffuseColor*=textureGrad(map,coord,dx,dy);
   else if(vMapUv.x>=-1.) diffuseColor*=textureGrad(surfaces,coord,dx,dy);
  `)
 }
 tenants.forEach((shop,i)=>{
  const {z,door:side,paint,trade}=shop
  const d=z+side*2.625,leaf=d-side*.25,hinge=leaf+side*.5,latch=leaf-side*.5
  // Painted frame and hinged leaf stand just proud of the shared glass plane.
  for(const t of [d-.83,d+.83])goods(box,paint,7.845,1.68,t,.085,3.22,.07)
  goods(box,paint,7.845,2.49,d,.085,.075,1.59)
  goods(box,paint,7.845,1.26,hinge+side*.045,.075,2.42,.035)
  // Fit the stiles between the rails to keep a single front face.
  const bottom=.18+.3/2,top=2.39-.085/2
  for(const t of [hinge,latch])goods(box,paint,7.825,(bottom+top)/2,t,.052,top-bottom,.078)
  goods(box,paint,7.825,2.39,leaf,.052,.085,1.078)
  goods(box,paint,7.825,.18,leaf,.052,.3,1.078)
  goods(box,paint,7.84,.16,d+side*.58,.052,.27,.5)
  brass(box,7.796,.16,leaf,.006,.15,.91)
  brass(box,7.76,.013,leaf,.13,.018,1.05)
  for(const y of [.4,1.25,2.2])brass(rod,7.795,y,hinge+side*.035,.022,.115,.022)
  if(shop.noren){
   for(let k=1;k<9;k++)goods(box,paint,7.825,1.34,leaf-.5+k/9,.026,2.03,.017)
   for(const y of [.86,1.62])goods(box,paint,7.826,y,leaf,.022,.026,.96)
   brass(box,7.794,1.13,latch,.009,.22,.043)
   // Three lightly rippled cloth panels hang on a bamboo rod.
   goods(rod,0xb78c57,7.74,2.43,leaf,.026,1.2,.026,0,0,Math.PI/2)
   for(const t of [-.54,.54])brass(box,7.785,2.43,leaf+t,.09,.022,.022)
   for(let k=0;k<3;k++){
    const cloth=new T.PlaneGeometry(1,1,10,5),p=cloth.attributes.position,uv=cloth.attributes.uv
    for(let j=0;j<p.count;j++){
     p.setZ(j,.018*Math.sin(p.getX(j)*8+k)*(1-uv.getY(j)))
     uv.setX(j,(k+uv.getX(j))/3)
    }
    print(cloth,i,'noren',7.735,2.21,leaf+(k-1)*.357,.348,.425)
   }
  }else{
   brass(rod,7.748,1.12,latch,.029,.63,.029)
   for(const y of [.87,1.37])brass(rod,7.777,y,latch,.018,.06,.018,0,Math.PI/2)
  }
  goods(box,0x3c3933,7.54,.014,leaf,.34,.014,.86)
  for(const t of [-.39,.39])goods(box,0x8a7657,7.54,.022,leaf+t,.31,.003,.015)
  // The wooden open plate hangs from two cords on the entrance glass.
  const tag=shop.noren?1.48:1.64,face=shop.noren?7.804:7.878
  goods(box,0xe5d3ae,face,tag,leaf,.013,.093,.27)
  print(card,i,'open',face-.008,tag,leaf,.263,.08)
  for(const s of [-.07,.07])goods(box,0x58402e,face,tag+.085,leaf+s*.6,.004,.1,.004,0,0,-s*5)
  print(card,i,'hours',7.884,1.3,d+side*.56,.36,.274)
  if(trade==='coffee'||trade==='bakery')print(card,i,'window',7.884,1.98,z+side*.875,1.02,.657)
  else{
   const labelZ=z+side*1.49
   for(const dz of [-.101,.101]){
    brass(box,7.89,2.828,labelZ+dz,.005,.86,.005)
    brass(bead,7.875,2.407,labelZ+dz,.016)
   }
   print(card,i,'window',7.884,2.31,labelZ,.368,.237)
  }
  print(card,i,'fascia',7.674,3.508,z-side*1.1,1.98,.309)

  // Opal sconces flank the opening at lintel height.
  for(const t of [d-.83,d+.83]){
   brass(box,7.794,2.16,t,.018,.24,.06)
   brass(rod,7.76,2.16,t,.02,.065,.02,0,Math.PI/2)
   glow(rod,7.718,2.16,t,.067,.17,.067)
   for(const y of [2.066,2.254])brass(rod,7.718,y,t,.075,.021,.075)
  }
  const s=z+side*1.95,hang=7.34
  brass(box,7.36,3.22,s,.62,.023,.023)
  brass(box,7.67,3.18,s,.018,.2,.065)
  brass(box,7.57,3.14,s,.23,.014,.014,0,.69)
  const [w,h]=shop.sign==='round'?[.54,.54]:shop.sign==='tall'?[.3,.75]:[.54,.421]
  const y=3.12-h/2
  for(const t of [-.1,.1])brass(rod,hang+t,3.15,s,.009,.13,.009)
  if(shop.sign==='round')goods(rod.clone().rotateX(Math.PI/2),paint,hang,y,s,w+.025,h+.025,.044)
  else goods(box,paint,hang,y,s,w+.025,h+.025,.044)
  for(const dir of [-1,1])
   print(shop.sign==='round'?disc:card,i,shop.sign,hang,y,s+dir*.0235,w,h,dir>0?0:Math.PI)

  if(shop.lantern){
   const t=d+side*.58
   for(let k=0;k<9;k++){
    const r=.12+.06*Math.sin((k+.5)*Math.PI/9)
    add('shopGlow',ball,0xdc7743,7.61,2.65+k*.034,t,r*1.55,.047,r*1.55)
   }
   for(const q of [2.625,2.95])goods(rod,0x28231f,7.61,q,t,.16,.035,.16)
   brass(box,7.65,3.06,t,.012,.2,.012)
   brass(box,7.65,3.16,t,.12,.014,.014)
  }
  if(shop.awning){
   const from=z-side*3.35,to=z+side*1.48,n=16,pitch=(to-from)/n,width=Math.abs(pitch)
   for(let k=0;k<n;k++){
    const t=from+(k+.5)*pitch,color=k%2?0xeee1c8:shop.awning
    goods(box,color,7.445,3.145,t,.515,.013,width,0,.559)
    goods(box,color,7.225,2.945,t,.012,.145,width)
   }
   brass(rod,7.23,3.02,(from+to)/2,.024,Math.abs(to-from),.024,0,0,Math.PI/2)
  }
  if(shop.menu){
   const t=z-side*1.05
   goods(box,0x8a6040,7.6,.64,t,.026,.76,.56,0,-.09)
   print(card,i,'menu',7.583,.64,t,.5,.672,-Math.PI/2,0,-.09)
   for(const q of [-.25,.25]){
    goods(box,0x8a6040,7.57,.3,t+q,.026,.6,.028,0,-.09)
    goods(box,0x8a6040,7.69,.49,t+q,.022,.99,.025,0,.1)
   }
  }

  if(trade==='coffee'){
   // Two-group machine, filter stand, gooseneck kettle and bean jars on the bar.
   const t=z-.93,top=1.032
   goods(box,0xd9d0bd,9.15,top+.29,t,.4,.2,.68)
   goods(box,0x2d3230,9.18,top+.055,t,.38,.11,.68)
   goods(box,0x2d3230,9.29,top+.16,t,.1,.14,.62)
   brass(box,8.945,top+.29,t,.012,.026,.65)
   for(const q of [-.18,.18]){
    brass(rod,9.02,top+.18,t+q,.085,.055,.085)
    goods(rod,0x4a2d20,8.94,top+.155,t+q,.03,.15,.03,0,Math.PI/2)
    glaze(cup,0xf0e5d0,9.02,top+.11,t+q,.065,.047,.065)
   }
   for(let k=0;k<12;k++)glaze(cup,0xf0e5d0,9.07+.11*(k%2),top+.391+(k>7?.061:0),t-.27+(k%8>>1)*.17,.075,.06,.075)
   const p=z+1.48
   goods(box,0x9a6b43,9.08,top+.23,p,.16,.023,.69)
   for(const q of [-.31,.31])brass(rod,9.08,top+.115,p+q,.018,.23,.018)
   for(let k=-1;k<=1;k++){
    glaze(cone,0xeee2cb,9.08,top+.285,p+k*.21,.125,.11,.125,0,Math.PI)
    goods(rod,0x3a2115,9.08,top+.341,p+k*.21,.108,.004,.108)
    glaze(body,0x5b2f1c,9.08,top,p+k*.21,.12,.14,.12)
   }
   glaze(body,0x3b4b48,9.02,top,z+.03,.17,.17,.17)
   glaze(spout,0x3b4b48,9.02,top+.04,z-.04,.13,.16,.14,Math.PI)
   goods(ring,0x6c4932,9.02,top+.09,z+.12,.13,.14,.1,Math.PI/2)
   for(let k=0;k<3;k++){
    const q=z+2.28+k*.18
    glaze(rod,[0x4a2818,0x65391f,0x372015][k],9.12,top+.095,q,.13,.19,.13)
    goods(rod,0xb98b59,9.12,top+.203,q,.14,.03,.14)
    goods(box,0xeee2cb,9.052,top+.1,q,.006,.07,.07)
   }
  }else if(trade==='bakery'){
   const top=1.032
   for(const [k,q] of [-2.35,-1.04,-.12].entries()){
    tray(9.14,top,z+q,.62)
    if(k===0)for(let j=0;j<4;j++)goods(ball,0xbc793b,9.04+j*.06,top+.06+j*.012,z+q,.072,.066,.56,.08*j-.12)
    else if(k===1)for(const r of [-.16,.16])loaf(9.15,top+.022,z+q+r,.24,.27)
    else for(let j=0;j<6;j++)pastry(9.06+j%2*.15,top+.027,z+q-.19+(j>>1)*.19,.12,.3*j)
   }
   // A low, tiered table faces the glass between the two pairs of stools.
   const t=z+.72
   goods(box,0x9a6b43,8.2,.69,t,.4,.045,1.34)
   for(const q of [-.6,.6])for(const x of [8.04,8.36])put(steel,x,.34,t+q,.028,.67,.028)
   goods(box,0x9a6b43,8.31,.96,t,.2,.026,1.28)
   for(const q of [-.58,.58])brass(rod,8.31,.83,t+q,.014,.25,.014)
   for(let k=0;k<3;k++)loaf(8.11,.714,t-.42+k*.42,.2,.3,[0xb97840,0x8b532d,0xc98a4c][k])
   for(let k=0;k<7;k++)pastry(8.3,.979,t-.5+k*.165,.125,.2*k)
   cover(i,9.15,top,z+.36,.15,.2)
  }else{
   const prints=[]
   const panes=[-2.625,-.875,.875,2.625].filter(q=>q!==side*2.625)
   panes.forEach((q,n)=>{
    // The potted plant already occupies this pane.
    if(q===2.625&&Math.abs(z/7)%4===1)return
    const t=z+q,top=trade==='flowers'?.4:.665
    put(wood,8.14,top-.022,t,.32,.044,1.58)
    for(const r of [-.7,.7])put(steel,8.16,(top-.044)/2,t+r,.22,top-.044,.025)
    displays[trade](i,top,t,n,prints)
    brass(rod,8.13,3.15,t,.065,.16,.065,0,-.2)
    glow(rod,8.114,3.069,t,.052,.008,.052,0,-.2)
   })
   niche(shop,prints)
  }
 })

 const patches=terrace({goods,glaze,brass,print,card,box,rod,ball,ring,cup,bowl,plate,lathe,pastry})
 shapes.tableShadows=mergeGeometries(patches.concat(shadows))
 put(0xffffff,0,0,0,1,1,1,0,'tableShadows')
 for(const [name,parts] of Object.entries(bins)){
  shapes[name]=mergeGeometries(parts)
  parts.forEach(g=>g.dispose())
  put(0xffffff,0,0,0,1,1,1,0,name)
 }
 // Warm bounce from the rooms keeps the goods legible against the low sun.
 function lit(roughness,metalness=0){
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness})
  material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(.3,.225,.145);
   `)
  }
  return material
 }
 return {
  clipStock,
  tableShadows:new T.ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
   vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v; void main(){gl_FragColor=vec4(.06,.028,.01,.52*(1.-smoothstep(.18,.5,length(v-.5))));}'
  }),
  niche:inset,
  shopGoods:lit(.72),
  shopGlaze:lit(.225,.12),
  shopBrass:lit(.46,.48),
  shopGlow:new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(1.9,1.9,1.9)}),
  shopPrint:new T.MeshBasicMaterial({map:sheet(),vertexColors:true,color:0xeee9df,transparent:true,alphaTest:.1,side:T.DoubleSide,toneMapped:false})
 }
}
