import * as T from 'three'
import {balconyGarden} from './crowns.js'

// The crown of each tower narrows in steps. Each ring of glazing is one floor,
// so balconies remain solid in silhouette and parallax works from the bank.
export function skyline(put,shapes,{white,steel,chrome}){
 const garden=balconyGarden(put,shapes)
 shapes.drum=new T.CylinderGeometry(.5,.5,1,48,1,true)
 const mantle=new T.MeshStandardMaterial({color:0x718591,metalness:.6,roughness:.23})
 mantle.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 panel; varying float level;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   panel=uv;
   level=instanceMatrix[3].y;
  `)
  s.fragmentShader='varying vec2 panel; varying float level;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float q=panel.x*48.;
   float r=fract(sin(floor(q)*71.8+floor(level)*26.3)*9513.2);
   float frame=smoothstep(.44-fwidth(q)*.3,.51,abs(fract(q)-.5));
   float blind=smoothstep(.93-.6*r,.96-.6*r,panel.y);
   float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
   vec3 tint=mix(vec3(.032,.053,.071),vec3(.51,.65,.76),.21+.55*rim+.13*r);
   vec3 curtain=r>.84?vec3(.42,.25,.13):vec3(.14,.14,.135);
   vec3 room=mix(tint,curtain,blind*.68);
   room*=.64+.36*smoothstep(.04,.3,1.-panel.y);
   outgoingLight=mix(room+.44*outgoingLight,vec3(.27,.27,.24),frame*.72);
   #include <opaque_fragment>
  `)
 }
 const stone=0xe1dcd0
 const towers=[[-87,-8,10,18],[-137,-78,8,14],[-151,-124,9,24],[-132,-150,10,19],
  [-74,-118,9,18],[-43,-111,8,13],[-23,-144,10,25],[1,-156,8,16],[23,-30,10,15]]
 for(const [x,z,r,n] of towers){
  const h=3.33
  for(let i=0;i<n;i++){
   const a=i/n
   const radius=r*(1-.14*a-.12*Math.max(0,(a-.7)/.3))
   const y=i*h-.9
   const ledge=radius+.94+.52*Math.cos(i*.65)
   put(0x718591,x,y+h*.5,z,radius*2,h,radius*2,0,'drum')
   put(stone,x,y,z,ledge*2,.29,ledge*2,0,'round')
   put(steel,x,y-.18,z,ledge*2-.19,.12,ledge*2-.19,0,'round')
   if(i%4===0)put(white,x,y+.36,z,2*ledge,.5,2*ledge,0,'round')
   if(i%3===1 && (x===-87||x===-43||x===23)){
    for(let j=0;j<9;j++){
     const b=j*.31+i*.49
     garden(x+ledge*Math.sin(b),y+.39,z+ledge*Math.cos(b),b)
    }
   }
  }
  put(white,x,n*h-.88,z,r*1.62,.46,r*1.62,0,'round')
  put(chrome,x,n*h-.49,z,r*1.28,.39,r*1.28,0,'round')
 }
 return mantle
}
