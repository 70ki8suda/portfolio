import * as T from 'three'
import {balconyGarden} from './crowns.js'

// Rounded square floor plates. Use the same outline for the glass, the
// overhangs and the vertical shades so they meet even at the corners.
const outline=(x,z)=>(x**4+z**4)**(-.25)
function pavilion(open){
 const geo=new T.CylinderGeometry(.5,.5,1,64,1,open)
 const v=geo.attributes.position
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),z=v.getZ(i)
  if(!x&&!z)continue
  const r=.5*outline(x,z)
  v.setXYZ(i,x*r,v.getY(i),z*r)
 }
 geo.computeVertexNormals()
 return geo
}

// Use the existing valley panorama for the reflected landscape. The room
// behind a pane is a ray/box intersection in window space, not another mesh.
function glazing(color,bays,valley){
 const mantle=new T.MeshStandardMaterial({color,metalness:.78,roughness:.13})
 mantle.customProgramCacheKey=()=>'tower-'+bays
 mantle.onBeforeCompile=s=>{
  s.uniforms.valleyMap={value:valley}
  s.vertexShader='varying vec2 panel; varying float level;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   panel=uv;
   level=instanceMatrix[3].y;
  `)
  s.fragmentShader='uniform sampler2D valleyMap; varying vec2 panel; varying float level;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eye=normalize(vViewPosition);
   vec3 up=viewMatrix[1].xyz;
   vec3 across=cross(up,normal);
   float facing=clamp(dot(normal,eye),.001,1.);
   float fresnel=pow(1.-facing,4.);
   float bay=panel.x*${bays}.;
   float y=panel.y;
   float width=max(.001,fwidth(bay));
   float aa=max(.001,fwidth(y));
   // Neighbouring panes share the same room. A separate seed controls each blind.
   vec2 seed=vec2(floor(bay/3.),floor(level));
   float room=fract(sin(dot(seed,vec2(12.31,42.19)))*937.1);
   float r=fract(sin(floor(bay)*71.8+floor(level)*26.3)*951.2);
   vec2 origin=vec2(fract(bay/3.),y);
   vec2 slope=-vec2(dot(eye,across)*.81,dot(eye,up))/facing;
   vec2 hit=abs(step(vec2(0.),slope)-origin)/max(abs(slope),vec2(.001));
   float depth=min(1.,min(hit.x,hit.y));
   vec2 back=origin+depth*slope;
   float ceiling=step(hit.y,min(hit.x,1.))*step(0.,slope.y);
   vec3 interior=mix(vec3(.009,.016,.022),vec3(.038,.029,.021),room);
   interior*=.42+.58*depth;
   interior+=vec3(.033,.025,.016)*step(hit.x,min(hit.y,1.));
   float light=1.-smoothstep(.012,.032+aa,abs(depth-.32));
   interior+=ceiling*(vec3(.021,.018,.016)+vec3(.85,.51,.22)*light*
    smoothstep(.62,.84,room)*step(.13,back.x)*step(back.x,.87));
   float blind=smoothstep(.98-.77*r-aa,.98-.77*r+aa,y)*smoothstep(.51,.71,room);
   interior=mix(interior,vec3(.23,.16,.105)*(.34+.6*r),blind);

   // The sky follows the same orientation and altitude as the valley dome.
   // Slight changes of plane between glass panels break up the reflection.
   vec3 n=normalize(normal+across*(r-.5)*.033+up*(room-.5)*.027);
   vec3 ray=inverseTransformDirection(reflect(-eye,n),viewMatrix);
   vec2 sky=vec2((atan(ray.z,-ray.x)+1.63)*.31831,.413+.66*asin(clamp(ray.y,-1.,1.)));
   vec3 reflection=texture2D(valleyMap,sky).rgb;
   float reveal=smoothstep(.012,.12,y)*(1.-smoothstep(.79,.96,y));
   float overhang=1.-smoothstep(.91,.97,y+max(0.,slope.y)*.18);
   float edge=.5-abs(fract(bay)-.5);
   float gasket=1.-smoothstep(.008,.034+width*.5,edge);
   float mullion=(1.-smoothstep(.003,.014+width*.5,edge))*.045/(.045+width);
   vec3 glass=interior*diffuseColor.rgb*(1.-fresnel)+reflection*
     mix(vec3(.64,.86,.96),vec3(1.),fresnel)*(.235+.62*fresnel)*(.77+.35*r);
   glass=glass*(.12+.88*overhang)*(.35+.65*reveal)+outgoingLight*.105;
   glass=mix(glass,vec3(.012,.018,.021),gasket*.92);
   outgoingLight=mix(glass,vec3(.46,.42,.34)*(.51+.49*overhang),mullion);
   #include <opaque_fragment>
  `)
 }
 return mantle
}

export function skyline(put,shapes,{white,steel,chrome,valley}){
 const garden=balconyGarden(put,shapes)
 shapes.drum=new T.CylinderGeometry(.5,.5,1,48,1,true)
 shapes.drumReed=shapes.drumGarden=shapes.drum
 shapes.drumCourt=pavilion(true)
 shapes.court=pavilion(false)
 const stone=0xe1dcd0,bronze=0xc3996c,h=3.33
 const towers=[
  [-87,-8,10,18,'ring'],[-137,-78,8,14,'court'],[-151,-124,9,24,'reed'],
  [-132,-150,10,19,'ring'],[-74,-118,9,18,'court'],[-43,-111,8,13,'garden'],
  [-23,-144,10,25,'reed'],[1,-156,8,16,'garden'],[23,-30,10,15,'ring']
 ]
 for(const [x,z,r,n,kind] of towers){
  const roof=n*h-.9
  if(kind==='court'){
   // A sheltered loggia every five floors, under a pale projecting roof.
   // The vertical champagne fins stop at the recessed garden levels.
   for(let i=0;i<=n;i++){
    const y=i*h-.9,tier=Math.floor(i/5),deck=i%5===0
    const w=r-.78*tier,d=w*.85,cx=x-.38*tier
    const plate=i===n?1.17:deck?1.84:.4
    put(white,cx,y,z,2*(w+plate),deck?.58:.27,2*(d+plate),0,'court')
    put(steel,cx,y-.22,z,2*(w+plate-.18),.23,2*(d+plate-.18),0,'court')
    if(i===n)break
    const recess=deck?.86:0
    put(0xffffff,cx,y+h/2,z,2*(w-recess),h,2*(d-recess),0,'drumCourt')
    if(deck){
     for(let j=0;j<11;j++){
      const a=1.08-.18*j,u=Math.sin(a),v=Math.cos(a),scale=outline(u,v)
      garden(cx+(w+1.42)*u*scale,y+.56,z+(d+1.42)*v*scale,Math.atan2(u**3,v**3))
     }
    }else if(i%5===1){
     const height=h*Math.min(4,n-i)
     for(let j=0;j<32;j++){
      const a=j*Math.PI/16,u=Math.sin(a),v=Math.cos(a),scale=outline(u,v)
      put(j%4===0?white:bronze,cx+u*scale*(w+.24),y+height/2,z+v*scale*(d+.24),
       j%4===0?.34:.16,height,.61,0,'box',Math.atan2(u**3,v**3))
     }
    }
   }
   put(chrome,x-1,roof+.61,z,r*1.35,.82,r*1.09,0,'court')
   continue
  }
  if(kind==='reed'){
   // Slender elliptical shaft. Full-height ribs rise past the top floor
   // to meet the swept rim of the open roof terrace.
   const w=r*.8,d=r*1.08
   for(let i=0;i<=n;i++){
    const y=i*h-.9
    if(i<n)put(0xffffff,x,y+h/2,z,2*w,h,2*d,0,'drumReed')
    const band=i%8===0||i===n
    put(band?white:steel,x,y,z,2*w+(band?1.3:.23),band?.57:.145,2*d+(band?1.3:.23),0,'round')
   }
   const top=a=>new T.Vector3(x+(w+.39)*Math.sin(a),roof+3.6+2.25*Math.sin(a),z+(d+.39)*Math.cos(a))
   for(let j=0;j<40;j++){
    const a=j*Math.PI/20,p=top(a),q=top(a+Math.PI/20)
    const length=p.distanceTo(q),dir=q.clone().sub(p),c=p.clone().lerp(q,.5)
    put(white,c.x,c.y,c.z,length+.07,.52,.61,Math.asin(dir.y/length),'box',Math.atan2(-dir.z,dir.x))
    put(j%2?chrome:white,p.x,(p.y-.9)/2,p.z,j%2?.12:.34,p.y+.9,.64,0,'box',a)
   }
   put(steel,x,roof+1.3,z,w*1.3,2.6,d*1.3,0,'round')
   put(white,x,roof+2.7,z,w*1.42,.23,d*1.42,0,'round')
   continue
  }
  if(kind==='garden'){
   // A series of planted terraces. Each successive wing steps back
   // towards the mountain, keeping the wider river balconies in sun.
   for(let i=0;i<=n;i++){
    const tier=Math.floor(i/3),y=i*h-.9
    const cx=x-.71*tier,cz=z-.52*tier,w=1.08*r-.69*tier
    const deck=i%3===0||i===n,lip=deck?(i%2?2.8:2.2):.46
    if(i<n)put(0xffffff,cx,y+h/2,cz,2*w,h,2*w,0,'drumGarden')
    put(white,cx,y,cz,2*(w+lip),deck?.62:.24,2*(w+lip),0,'round')
    put(deck?bronze:steel,cx,y-(deck?.38:.18),cz,2*(w+lip-.16),.18,2*(w+lip-.16),0,'round')
    if(!deck)continue
    for(let j=0;j<23;j++){
     const angle=-1.35+j*.16+.48*Math.sin(i)
     if(Math.cos(3*angle+tier)>.85)continue
     const reach=w+lip-.3,u=Math.sin(angle),v=Math.cos(angle)
     garden(cx+reach*u,y+.57,cz+reach*v,angle)
     if(j%4===1&&i>0){
      const height=i===n?3.1:1.44+.51*Math.sin(7*angle)
      const px=cx+(reach-1)*u,pz=cz+(reach-1)*v
      put(0x71553c,px,y+.32+height*.28,pz,.12,height*.56,.12,0,'round')
      put(0x608043,px,y+.32+height*.35,pz,2.8,height,2.6,0,'canopyBed',angle)
     }
    }
   }
   put(steel,x-3,roof+1.34,z-2,r*.96,2.68,r*.96,0,'round')
   put(white,x-3,roof+2.76,z-2,r*1.47,.23,r*1.47,0,'round')
   continue
  }
  for(let i=0;i<n;i++){
   const a=i/n
   const radius=r*(1-.14*a-.12*Math.max(0,(a-.7)/.3))
   const y=i*h-.9
   const ledge=radius+.94+.52*Math.cos(i*.65)
   put(0x718591,x,y+h*.5,z,radius*2,h,radius*2,0,'drum')
   put(stone,x,y,z,ledge*2,.29,ledge*2,0,'round')
   put(steel,x,y-.18,z,ledge*2-.19,.12,ledge*2-.19,0,'round')
   if(i%4===0)put(white,x,y+.36,z,2*ledge,.5,2*ledge,0,'round')
   if(i%3===1 && (x===-87||x===23)){
    for(let j=0;j<9;j++){
     const b=j*.31+i*.49
     garden(x+ledge*Math.sin(b),y+.39,z+ledge*Math.cos(b),b)
    }
   }
  }
  put(white,x,n*h-.88,z,r*1.62,.46,r*1.62,0,'round')
  put(chrome,x,n*h-.49,z,r*1.28,.39,r*1.28,0,'round')
 }
 return {drum:glazing(0xc9dbe0,48,valley),drumCourt:glazing(0xd0b39d,64,valley),
  drumGarden:glazing(0x9ab8b3,44,valley),drumReed:glazing(0x83a2ba,40,valley)}
}
