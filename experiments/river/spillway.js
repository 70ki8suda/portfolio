import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// A swept ceramic head rises from the planting. The channel is let into
// its reveal with a shadow gap, a wet bed and two raised cheeks.
export function spillway(add,loader,time){
 const block=(key,x,y,z,w,h,d,r)=>add(key,new RoundedBoxGeometry(w,h,d,2,r).translate(x,y,z))
 // Sweep the foot back while keeping the mouth flush with the water.
 const head=new RoundedBoxGeometry(.364,.65,.646,7,.137)
 const v=head.attributes.position
 for(let i=0;i<v.count;i++){
  const t=(v.getY(i)+.325)/.65
  v.setXYZ(i,v.getX(i)-.916-.139*(1-t*t),v.getY(i)+.49,v.getZ(i)*(.79+.21*t))
 }
 head.computeVertexNormals()
 add('shell',head)
 block('drain',-.935,.819,0,.284,.054,.49,.026)
 block('shell',-.906,.862,0,.357,.075,.587,.037)
 block('drain',-.762,.735,0,.088,.118,.442,.042)
 block('brass',-.72,.735,0,.019,.093,.399,.009)
 block('drain',-.705,.734,0,.015,.078,.369,.007)
 block('brass',-.60,.719,0,.253,.027,.352,.008)
 block('shell',-.641,.699,0,.293,.034,.354,.016)
 for(const side of [-1,1])block('brass',-.60,.746,.17*side,.253,.048,.012,.005)
 // Horizontal exit speed ~0.75m/s. Gravity accelerates the sheet while
 // surface tension draws its edges together in the last few centimetres.
 const fall=new T.PlaneGeometry(1,1,40,32)
 const p=fall.attributes.position
 for(let i=0;i<p.count;i++){
  const u=p.getX(i),t=.5-p.getY(i)
  p.setXYZ(i,-.479+.204*t,.742-.371*t*t,.321*u*(1-.29*t*t))
 }
 fall.computeVertexNormals()
 add('stream',fall)
 add('stream',new T.PlaneGeometry(.242,.323).rotateX(-Math.PI/2).translate(-.60,.742,0))
 add('pool',new T.CircleGeometry(1.224,112).rotateX(-Math.PI/2).translate(0,.38,0))

 const stream=new T.MeshStandardMaterial({
  color:0x82aca9,roughness:.08,metalness:.65,transparent:true,opacity:.58,
  side:T.DoubleSide,depthWrite:false
 })
 stream.onBeforeCompile=s=>{
  s.uniforms.clock=time
  const header='uniform float clock;varying vec3 local;\n'
  s.vertexShader=header+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   local=position;
   float a=position.z*155.+sqrt(max(.0,.742-position.y))*15.-clock*13.;
   transformed.x+=.005*sin(a)*smoothstep(0.,.32,.742-position.y);
  `)
  s.fragmentShader=header+s.fragmentShader.replace('#include <normal_fragment_maps>',`
   float down=sqrt(max(.0,.742-local.y));
   float strand=sin(135.*local.z+down*14.-clock*12.+1.8*sin(local.z*98.-down*22.+clock*16.))*.52+
                sin(315.*local.z-down*17.+clock*11.+1.1*cos(down*51.-clock*30.))*.25;
   float froth=smoothstep(.41,.61,down);
   normal=normalize(normal+mat3(viewMatrix)*vec3(0.,.18*sin(down*59.-clock*26.),strand*.46));
   diffuseColor.a=clamp(.34+.32*abs(strand)+.23*froth+.27*smoothstep(.105,.15,abs(local.z)),0.,1.);
   totalEmissiveRadiance+=vec3(.65,.86,.9)*(.055+froth*.31+.64*pow(abs(strand),5.));
  `)
 }
 // CC0 https://polyhaven.com/a/ganges_river_pebbles
 const bed=loader.load(new URL('./shingle.webp',import.meta.url).href)
 bed.colorSpace=T.SRGBColorSpace
 bed.wrapS=bed.wrapT=T.RepeatWrapping
 const pool=new T.MeshStandardMaterial({roughness:.091,metalness:.26})
 pool.onBeforeCompile=s=>{
  s.uniforms.springTime=time
  s.uniforms.shingle={value:bed}
  s.vertexShader='varying vec2 site;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n site=position.xz;')
  s.fragmentShader='varying vec2 site;uniform float springTime;uniform sampler2D shingle;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
   vec2 d=site+vec2(.277,0.);
   float t=springTime,r=length(d);
   vec2 slope=.014*sin(site.yx*27.+t*2.1)+.011*cos(site*36.-t*2.7);
   for(int i=-1;i<=1;i++){
    float f=float(i);
    vec2 v=d+vec2(.006*sin(t*7.+f),.098*f);
    float l=length(v);
    slope+=v/(l+.01)*(.092*cos(l*(58.+7.*f)-t*(10.+f)+f*2.1)+
     .044*sin(l*94.-t*13.))*exp(-l*2.35);
   }
   float rim=length(site);
   slope+=.017*site*sin(55.*rim+t*6.)*smoothstep(.49,1.2,rim);
   normal=normalize(mat3(viewMatrix)*vec3(slope.x,1.,slope.y));
   vec3 look=normalize(vViewPosition);
   vec2 ray=(look*mat3(viewMatrix)).xz;
   float grazing=pow(1.-max(0.,dot(look,normal)),3.);
   vec2 bottom=site-ray*.126+slope*.158;
   vec3 stones=texture2D(shingle,bottom*.81).rgb;
   float glint=pow(.5+.5*sin(dot(bottom,vec2(31.,17.))+sin(bottom.y*32.+t)+slope.x*16.+t),6.);
   float edge=1.-smoothstep(1.08,1.228,rim);
   diffuseColor.rgb=mix(stones*vec3(.46,.84,.81)*(.62+.31*glint),vec3(.024,.135,.127),.31+.6*grazing)*(.27+.73*edge);
   float jet=length(vec2(d.x,max(0.,abs(d.y)-.093)));
   float bubbles=sin(site.x*392.+t*21.)*cos(site.y*287.-t*15.);
   float foam=(1.-smoothstep(.013,.092,jet+.016*sin(89.*site.y+t*9.)))*(.58+.37*bubbles);
   totalEmissiveRadiance+=vec3(.58,.83,.84)*foam;
  `)
 }
 // Short ballistic arcs, with staggered emission across the width of the weir.
 for(let i=0;i<78;i++){
  const r=.0016+.0026*(.5+.5*Math.sin(i*47))
  add('spritz',new T.IcosahedronGeometry(r,0).scale(1,1.37,1).translate(-.28,.38,(i/77-.5)*.218))
 }
 const spritz=new T.MeshBasicMaterial({color:0xe1ffff,transparent:true,opacity:.79,depthWrite:false})
 spritz.onBeforeCompile=s=>{
  s.uniforms.clock=time
  s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float id=floor(float(gl_VertexID)/60.);
   float a=fract(id*.618)*6.283;
   float speed=.42+.77*fract(id*.443);
   float t=fract(clock*4.905/speed+id*.75488)*speed/4.905;
   transformed+=vec3(.17+.52*cos(a),speed-4.905*t,.37*sin(a))*t;
  `)
 }
 return {pool,stream,spritz}
}
