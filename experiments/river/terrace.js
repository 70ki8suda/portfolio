import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {tables} from './promenade.js'

// Reuse the shop material batches and texture atlas. Local dimensions are metres.
export function terrace({goods,glaze,brass,print,card,box,rod,ball,ring,cup,bowl,plate,lathe,pastry}){
 const linen=0xeae2d7
 const patches=[]
 const contact=(x,z,r)=>patches.push(new T.PlaneGeometry(r,r).rotateX(-Math.PI/2).translate(x,.7795,z))
 const stem=(points,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),16,r,6)
 const china=lathe([[0,0],[.29,0],[.29,.062],[.43,.23],[.49,.59],[.5,.69],[.46,.69],[.415,.34],[.32,.20],[0,.17]])
 function coffee(x,z,colour){
  contact(x,z,.225)
  glaze(plate,linen,x,.78,z,.174,.137,.174)
  glaze(china,colour,x,.795,z,.112,.108,.112)
  glaze(ring,colour,x+.056,.834,z,.043,.047,.064)
  goods(rod,0xab653a,x,.859,z,.098,.003,.098)
  // A rosetta in the crema.
  for(let j=0;j<5;j++)for(const k of [-1,1]){
   goods(ball,0xffdaad,x+k*.012,.861,z+.016-j*.008,.034-j*.003,.001,.009,k*.44)
  }
  goods(ball,linen,x,.862,z,.004,.001,.058)
 }
 function napkin(x,z){
  goods(box,0x8f9c92,x,.784,z,.082,.01,.204)
  for(let i=0;i<3;i++)goods(box,linen,x-.029+.004*i,.7892,z,.0015,.0006,.2)
  brass(box,x,.794,z,.006,.005,.096)
  brass(ball,x,.796,z+.06,.025,.006,.04)
 }
 function posy(x,z,n){
  contact(x,z,.14)
  const vase=lathe([[0,0],[.34,0],[.5,.36],[.42,.59],[.19,.81],[.18,1],[.14,1],[.12,.84]])
  glaze(vase,[0x58928d,0xdcba9a,0x42616f][n%3],x,.779,z,.095,.138,.095)
  for(let j=0;j<5;j++){
   const a=j*2.4+n,r=j?.055:.009,h=.99+.034*Math.sin(a)
   const tx=x+r*Math.sin(a),tz=z+r*Math.cos(a)
   goods(stem([[x,.902,z],[x,.934,z],[tx,h,tz]],.0017),0x53783e,0,0,0)
   goods(ball,0x658c48,tx,.945,tz,.014,.021,.058,a,.3,.55)
   for(let k=0;k<7;k++){
    const b=k*.897
    goods(ball,j%3?0xfff7e1:0xd9683b,tx+.014*Math.sin(b),h,tz+.014*Math.cos(b),.013,.009,.028,b,0,-.36)
   }
   goods(ball,0xe2a038,tx,h+.005,tz,.013,.013,.013)
  }
 }
 for(const [i,z] of tables.entries()){
  const x=5.29
  if(z===-5.8||z===-55||z===-46.7){
   coffee(x-.138,z+.18,0x376461)
   napkin(x+.074,z+.19)
   contact(x-.059,z-.131,.26)
   glaze(plate,0xd9c9ae,x-.059,.78,z-.131,.211,.155,.211)
   pastry(x-.067,.804,z-.14,.137,.42)
   posy(x+.249,z-.095,i)
  }else if(z===-21.5){
   contact(x-.077,z-.212,.158)
   glaze(bowl,0x88c4bb,x-.077,.78,z-.212,.156,.143,.156)
   for(let j=0;j<3;j++)
    goods(ball,[0xdee5a7,0xffe0b6,0xe98969][j],x-.11+j*.032,.85+j*.008,z-.22+.023*(j%2),.068,.066,.065)
   napkin(x+.08,z-.197)
   contact(x+.217,z+.083,.1)
   glaze(cup,0x53827e,x+.217,.78,z+.083,.073,.109,.073)
  }else if(z===-9.3||z===-50.4){
   coffee(x+.097,z-.217,linen)
   const tilt=.23
   goods(box,0x324958,x-.063,.797,z+.119,.204,.036,.212,tilt)
   goods(box,linen,x-.063,.799,z+.119,.198,.03,.207,tilt)
   print(card,i,'card',x-.063,.816,z+.119,.202,.21,tilt,0,-Math.PI/2)
  }else if(i%3!==1)posy(x+.226,z-.06,i)
 }
 // A leather bag resting on the bench and a loose lead running to the dog.
 const hide=0x88431e
 goods(new RoundedBoxGeometry(.239,.326,.352,3,.047),hide,4.935,.615,-17.265)
 goods(new RoundedBoxGeometry(.046,.175,.337,2,.019),0xab5b2b,4.823,.682,-17.265)
 for(const d of [-1,1]){
  goods(box,0x61331e,4.795,.619,-17.265+d*.103,.013,.176,.029)
  brass(box,4.784,.614,-17.265+d*.103,.014,.023,.035)
 }
 goods(stem([[4.926,.74,-17.395],[4.927,.866,-17.35],[4.927,.862,-17.19],[4.928,.744,-17.142]],.012),hide,0,0,0)
 goods(stem([[4.415,.571,-16.709],[4.308,.388,-16.864],[4.186,.255,-17.204],[4.086,.461,-17.562]],.008),0x9a3b22,0,0,0)
 goods(ring,0xaa3618,4.018,.411,-17.568,.219,.234,.162,-.72,0,1.91)
 brass(ball,3.943,.322,-17.47,.029,.034,.015)
 return patches
}
