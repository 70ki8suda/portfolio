import * as T from 'three'
import {roomAtlas} from './interiors.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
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

// Section through the inset soffit, shadow joint and rolled ceramic nose.
// Keep the perimeter and the radius in UV for the seams beneath the terrace.
function terrace(square){
 const profile=[
  [0,-.68,0x3c281e],[.33,-.68,0x68412e],[.46,-.68,0xbf8960],[.485,-.68,0xd2a479],
  [.486,-.67,0x533627],[.486,-.46,0x24201e],[.495,-.46,0x24201e],
  [.498,-.44,0xc7b396],[.5,-.32,0xfff7e8],[.5,.35,0xfffcf3],
  [.499,.45,0xfffbf1],[.496,.5,0xfffbf1],[.49,.5,0xfffbf1],[0,.5,0xeae4d9]
 ]
 const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),64)
 const {position,uv}=geo.attributes
 const colors=[]
 for(let i=0;i<position.count;i++){
  const [radius,,tint]=profile[i%profile.length]
  const x=position.getX(i),z=position.getZ(i)
  if(square && radius){
   const scale=radius*outline(x,z)
   position.setXYZ(i,x*scale,position.getY(i),z*scale)
  }
  uv.setY(i,radius*2)
  new T.Color(tint).toArray(colors,colors.length)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 return geo
}

function ceramic(){
 const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.29,roughness:.24,envMapIntensity:.74})
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 rimUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   rimUV=uv;
  `)
  s.fragmentShader='varying vec2 rimUV;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float panel=rimUV.x*32.;
   float aa=max(.001,fwidth(panel));
   float seam=1.-smoothstep(.005,.012+aa*.5,abs(fract(panel+.5)-.5));
   outgoingLight*=1.-.62*seam*.034/(.034+aa);
   float radius=rimUV.y;
   float inner=1.-smoothstep(.935,.97,radius);
   float under=max(0.,-dot(normal,viewMatrix[1].xyz))*inner;
   float strip=1.-smoothstep(.002,.008+fwidth(radius)*.45,abs(radius-.918));
   outgoingLight=mix(outgoingLight,vec3(.18,.093,.045)*smoothstep(.64,1.,radius)*
      (.3-.12*seam)+outgoingLight*.14+vec3(.48,.29,.14)*strip,under);
   #include <opaque_fragment>
  `)
 }
 return mat
}

// Use the existing valley panorama for the reflected landscape. The room
// behind a pane is a ray/box intersection in window space, not another mesh.
// Box faces have independent UVs and variable spans. The ring has six
// structural bays per wing. Other facades use the measured frontage.
function glazing(color,bays,valley,suites){
 const mantle=new T.MeshStandardMaterial({color,metalness:.62,roughness:.085})
 mantle.customProgramCacheKey=()=>'tower-'+bays
 mantle.onBeforeCompile=s=>{
  s.uniforms.valleyMap={value:valley}
  s.uniforms.suites={value:suites}
  s.vertexShader='varying vec2 panel; varying float level,span,phase;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   panel=uv;
   level=instanceMatrix[3].y;
   ${bays?`span=${bays}.;phase=0.;`:`
    float frontage=length(abs(normal.x)>.5?instanceMatrix[2].xyz:instanceMatrix[0].xyz);
    vec2 locationXZ=instanceMatrix[3].xz;
    span=abs(locationXZ.y+49.73)<.02?6.:max(3.,floor(frontage/1.62+.5));
    phase=dot(floor(locationXZ),vec2(.43,1.51))+normal.x*2.+normal.z;
   `}
  `)
  s.fragmentShader='uniform sampler2D suites,valleyMap; varying vec2 panel; varying float level,span,phase;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eye=normalize(vViewPosition);
   vec3 up=viewMatrix[1].xyz;
   vec3 across=cross(up,normal);
   float facing=clamp(dot(normal,eye),.001,1.);
   float fresnel=pow(1.-facing,4.);
   float bay=panel.x*span;
   float y=panel.y;
   float width=max(.001,fwidth(bay));
   float aa=max(.001,fwidth(y));
   // Work in bays, keeping a corner room intact across the UV seam.
   float suitesPerFloor=ceil(span/3.);
   float address=panel.x*suitesPerFloor;
   vec2 seed=vec2(floor(address)+phase,floor(level));
   float room=fract(sin(dot(seed,vec2(12.31,42.19)))*937.1);
   float r=fract(sin(floor(bay)*71.8+floor(level)*26.3)*951.2);
   float tenancy=fract(room*13.37+floor(level)*.27);
   float retail=1.-step(6.,level);
   float kind=mix(2.+floor(room*6.),floor(room*2.),retail);
   vec2 cell=vec2(mod(kind,4.),3.-floor(kind/4.));
   vec2 origin=vec2(fract(address),y);
   vec2 slope=-vec2(dot(eye,across)*.62,dot(eye,up)*.92)/facing;
   vec2 hit=abs(step(vec2(0.),slope)-origin)/max(abs(slope),vec2(.001));
   float depth=min(1.,min(hit.x,hit.y));
   vec2 back=origin+depth*slope;
   float ceiling=step(hit.y,min(hit.x,1.))*step(0.,slope.y);
   float side=step(hit.x,min(hit.y,1.));
   // Limit the mip footprint to one cell, even at wrap boundaries.
   float footprint=max(aa,width/3.);
   float lod=clamp(log2(256.*footprint)-.55,0.,4.);
   float pad=exp2(lod)/256.;
   vec2 rearUV=(cell+clamp(back,pad,1.-pad))*.25;
   vec3 rear=textureLod(suites,rearUV,lod).rgb;
   float trim=smoothstep(.02,.12,min(back.x,1.-back.x));
   vec3 interior=mix(vec3(.021,.031,.035),vec3(.112,.089,.071),room);
   interior+=side*(.06+.1*depth)*vec3(.96,.84,.73);
   interior=mix(interior,rear*(.58+.42*trim),step(1.,depth));
   float strips=abs(fract(depth*3.5)-.5);
   float light=(1.-smoothstep(.044,.08+aa,strips))*step(.12,back.x)*step(back.x,.88);
   interior+=ceiling*(vec3(.086,.076,.062)*(1.-depth)+vec3(.91,.76,.53)*light*(.13+.78*tenancy));
   // Desks and counters sit nearer the window; the same sightline must
   // reach them before it strikes a partition or the ceiling.
   float setback=.29+.12*room;
   vec2 front=origin+slope*setback;
   if(tenancy<.42)front.x=1.-front.x;
   vec2 nearUV=(cell-vec2(0.,2.)+clamp(front,pad,1.-pad))*.25;
   vec4 furniture=textureLod(suites,nearUV,lod);
   float visible=smoothstep(setback,setback+.045,depth);
   interior=mix(interior,furniture.rgb*vec3(1.06,.97,.9),furniture.a*visible*(.61+.2*tenancy));
   float blind=smoothstep(.98-.43*r-aa,.98-.43*r+aa,y)*smoothstep(.69,.86,room)*(1.-retail);
   interior=mix(interior,vec3(.216,.191,.158)*(.51+.42*r),blind);
   float clarity=(1.-smoothstep(.092,.25,footprint))*smoothstep(.12,.62,facing);
   interior=mix(vec3(.077,.119,.137),interior*(.30+.18*tenancy+.19*retail),clarity*.87);

   // The sky follows the same orientation and altitude as the valley dome.
   // Slight changes of plane between glass panels break up the reflection.
   vec3 n=normalize(normal+across*(r-.5)*.033+up*(room-.5)*.027);
   vec3 ray=inverseTransformDirection(reflect(-eye,n),viewMatrix);
   vec2 sky=vec2((atan(ray.z,-ray.x)+1.63)*.31831,.413+.66*asin(clamp(ray.y,-1.,1.)));
   // Filter along the curved surface, never across the jumps between panes.
   vec3 baseRay=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
   vec3 reflection=textureGrad(valleyMap,sky,vec2(length(dFdx(baseRay.xz))*.31831,dFdx(baseRay.y)*.66),
     vec2(length(dFdy(baseRay.xz))*.31831,dFdy(baseRay.y)*.66)).rgb;
   float reveal=smoothstep(.012,.12,y)*(1.-smoothstep(.79,.96,y));
   float overhang=1.-smoothstep(.88,.97,y+max(0.,slope.y)*.18);
   float edge=.5-abs(fract(bay)-.5);
   float gasket=1.-smoothstep(.008,.034+width*.5,edge);
   float mullion=(1.-smoothstep(.003,.014+width*.5,edge))*.045/(.045+width);
   // The eave shades the sky reflection, not the room behind the glass.
   vec3 transmission=interior*mix(diffuseColor.rgb,vec3(.84,.936,1.),.64)*(1.-fresnel);
   vec3 reflected=reflection*mix(vec3(.7,.91,.97),vec3(1.),fresnel)
    *(.21+.60*fresnel)*(.79+.37*r);
   vec3 glass=(transmission+reflected*(.12+.88*overhang))*(.26+.74*reveal)+outgoingLight*.065;
   glass=mix(glass,vec3(.012,.018,.021),gasket*.92);
   outgoingLight=mix(glass,vec3(.46,.42,.34)*(.51+.49*overhang),mullion);
   #include <opaque_fragment>
  `)
 }
 return mantle
}

export function skyline(put,shapes,{white,steel,chrome,valley}){
 const garden=balconyGarden(put,shapes)
 const suites=roomAtlas()
 shapes.drum=new T.CylinderGeometry(.5,.5,1,48,1,true)
 shapes.drumReed=shapes.drumGarden=shapes.drum
 shapes.drumCourt=pavilion(true)
 shapes.court=pavilion(false)
 shapes.drumDeck=terrace(false)
 shapes.drumLoggia=terrace(true)
 shapes.drumFin=shapes.drumSpar=new RoundedBoxGeometry(1,18,2,1,.21).scale(1,1/18,.5)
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
    if(deck)put(white,cx,y,z,2*(w+plate),.58,2*(d+plate),0,'drumLoggia')
    else{
     put(white,cx,y,z,2*(w+plate),.27,2*(d+plate),0,'court')
     put(steel,cx,y-.22,z,2*(w+plate-.18),.23,2*(d+plate-.18),0,'court')
    }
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
      put(bronze,cx+u*scale*(w+.24),y+height/2,z+v*scale*(d+.24),
       j%4===0?.34:.16,height,.61,0,'drumFin',Math.atan2(u**3,v**3))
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
    put(chrome,p.x,(p.y-.9)/2,p.z,j%2?.12:.34,p.y+.9,.64,0,'drumSpar',a)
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
    if(!deck){
     put(white,cx,y,cz,2*(w+lip),.24,2*(w+lip),0,'round')
     put(steel,cx,y-.18,cz,2*(w+lip-.16),.18,2*(w+lip-.16),0,'round')
     continue
    }
    put(white,cx,y,cz,2*(w+lip),.62,2*(w+lip),0,'drumDeck')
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
   if(i%4===0)put(white,x,y+.22,z,2*ledge,.74,2*ledge,0,'drumDeck')
   else{
    put(stone,x,y,z,ledge*2,.29,ledge*2,0,'round')
    put(steel,x,y-.18,z,ledge*2-.19,.12,ledge*2-.19,0,'round')
   }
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
 const trim=ceramic()
 const metal=color=>new T.MeshStandardMaterial({color,metalness:.68,roughness:.27,envMapIntensity:1.18})
 return {bankGlass:glazing(0x9bb8bb,0,valley,suites),drumDeck:trim,drumLoggia:trim,drumFin:metal(0xf3d4a9),drumSpar:metal(0xeff9ff),
  drum:glazing(0xc9dbe0,48,valley,suites),drumCourt:glazing(0xd0b39d,64,valley,suites),
  drumGarden:glazing(0x9ab8b3,44,valley,suites),drumReed:glazing(0x83a2ba,40,valley,suites)}
}
